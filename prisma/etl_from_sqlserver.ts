import { execFileSync } from 'child_process';
import { PrismaClient } from '@prisma/client';
import { INSTITUTIONAL_USERS } from '../src/types/auth';
import { INITIAL_PROSPECTS } from '../src/lib/data/initialData';
import { DEFAULT_NOTIFICATION_RULES, INITIAL_NOTIFICATIONS } from '../src/types/notifications';
import { INITIAL_CLABES_VIRTUALES, INITIAL_SPEI_INBOUND } from '../src/lib/data/coreData';

const prisma = new PrismaClient();

function querySqlServerJson<T = Record<string, unknown>>(sql: string): T[] {
  const wrapped = `SET NOCOUNT ON; SELECT ISNULL((${sql} FOR JSON PATH), '[]');`;
  const raw = execFileSync(
    'sqlcmd',
    ['-S', 'localhost', '-E', '-d', 'dcLanAhora', '-y', '0', '-f', '65001', '-Q', wrapped],
    {
      encoding: 'utf8',
      maxBuffer: 128 * 1024 * 1024,
    }
  );
  const start = raw.indexOf('[');
  const end = raw.lastIndexOf(']');
  if (start === -1 || end === -1) return [];
  const cleaned = raw.slice(start, end + 1).replace(/\r?\n/g, '').trim();
  if (!cleaned || cleaned === '[]') return [];
  return JSON.parse(cleaned) as T[];
}

function fmtDate(val: unknown): string {
  if (!val) return '';
  const s = String(val);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return s.slice(0, 19);
}

function mapNivel(nivel?: string): 'BRONCE' | 'PLATA' | 'ORO' | 'DIAMANTE' {
  const u = (nivel || '').toUpperCase();
  if (u.includes('DIAM')) return 'DIAMANTE';
  if (u.includes('ORO') || u.includes('PLAT')) return 'ORO';
  if (u.includes('PLATA')) return 'PLATA';
  return 'BRONCE';
}

function mapEstatusDv(est?: string): 'ACTIVO' | 'CANCELADO' | 'REESTRUCTURA' {
  const u = (est || '').toUpperCase();
  if (u.includes('REEST') || u.includes('CONV')) return 'REESTRUCTURA';
  if (u.includes('CANC') || u.includes('BAJA') || u.includes('INACT')) return 'CANCELADO';
  return 'ACTIVO';
}

function mapEstatusCredito(est?: string, diasAtraso = 0): 'VIGENTE' | 'LIQUIDADO' | 'EN MORA' | 'CANCELADO' {
  const u = (est || '').toUpperCase();
  if (u.includes('LIQ') || u.includes('PAG')) return 'LIQUIDADO';
  if (u.includes('CANC')) return 'CANCELADO';
  if (diasAtraso > 0 || u.includes('MORA') || u.includes('VENC')) return 'EN MORA';
  return 'VIGENTE';
}

async function main() {
  console.log('🚀 Iniciando ETL Real: SQL Server [dcLanAhora] (18 Nov 2026) → PostgreSQL 16 [lanahora_core]...\n');

  // 1. SUCURSALES (Todas)
  const sucursalesSql = querySqlServerJson<{
    SucursalID: number;
    Sucursal: string;
    SucursalNombre?: string;
    Ciudad?: string;
    Estado?: string;
    Telefono?: string;
    activo?: boolean;
    importeLimiteCreditoDefault?: number;
  }>(`
    SELECT SucursalID, Sucursal, SucursalNombre, Ciudad, Estado, Telefono, activo, importeLimiteCreditoDefault
    FROM dbo.Sucursales
    ORDER BY SucursalID
  `);

  for (const s of sucursalesSql) {
    const id = `suc-${s.SucursalID}`;
    const clave = `SUC-${String(s.SucursalID).padStart(2, '0')}`;
    await prisma.sucursal.upsert({
      where: { id },
      update: {
        nombre: (s.SucursalNombre || s.Sucursal || `SUCURSAL ${s.SucursalID}`).trim(),
        estado: (s.Estado || 'Coahuila').trim(),
        telefono: s.Telefono || null,
        estatus: s.activo === false ? 'INACTIVA' : 'ACTIVA',
      },
      create: {
        id,
        clave,
        nombre: (s.SucursalNombre || s.Sucursal || `SUCURSAL ${s.SucursalID}`).trim(),
        estado: (s.Estado || 'Coahuila').trim(),
        telefono: s.Telefono || null,
        estatus: s.activo === false ? 'INACTIVA' : 'ACTIVA',
        metadata: s as unknown as object,
      },
    });
  }
  console.log(`✓ Sucursales migradas: ${sucursalesSql.length}`);

  // 2. USUARIOS INSTITUCIONALES (Top 150 activos + cuentas admin locales)
  const usuariosSql = querySqlServerJson<{
    UsuarioID: number;
    Usuario: string;
    Nombre?: string;
    Correo?: string;
    PerfilUsuario?: string;
    Sucursal?: string;
    Bloqueado?: boolean;
    TodosLosCoordinadores?: boolean;
    telefonoMovil?: string;
  }>(`
    SELECT TOP 150
      u.UsuarioID, u.Usuario, u.Nombre, u.Correo,
      ISNULL(p.PerfilUsuario, 'OPERATIVO') AS PerfilUsuario,
      ISNULL(s.Sucursal, 'CORPORATIVO') AS Sucursal,
      u.Bloqueado, u.TodosLosCoordinadores, u.telefonoMovil
    FROM dbo.Usuarios u
    LEFT JOIN dbo.UsuariosPerfiles p ON u.PerfilUsuarioID = p.PerfilUsuarioID
    LEFT JOIN dbo.Sucursales s ON u.sucursalId = s.SucursalID
    WHERE ISNULL(u.Bloqueado, 0) = 0
    ORDER BY u.fhUltimoAcceso DESC, u.UsuarioID DESC
  `);

  const seenEmails = new Set<string>(INSTITUTIONAL_USERS.map((u) => u.email.toLowerCase()));
  let usrCount = 0;
  for (const u of usuariosSql) {
    const emailRaw = (u.Correo && u.Correo.includes('@') ? u.Correo : `${u.Usuario}@lanahora.com`).trim().toLowerCase();
    if (seenEmails.has(emailRaw)) continue;
    seenEmails.add(emailRaw);
    await prisma.usuarioInstitucional.upsert({
      where: { email: emailRaw },
      update: {
        nombre: (u.Nombre || u.Usuario || 'Usuario').trim(),
        rol: u.PerfilUsuario || 'OPERATIVO',
        sucursal: (u.Sucursal || 'CORPORATIVO').trim(),
      },
      create: {
        id: `usr-sql-${u.UsuarioID}`,
        nombre: (u.Nombre || u.Usuario || 'Usuario').trim(),
        email: emailRaw,
        puesto: u.PerfilUsuario || 'OPERATIVO',
        rol: u.PerfilUsuario || 'OPERATIVO',
        sucursal: (u.Sucursal || 'CORPORATIVO').trim(),
        alcance: u.TodosLosCoordinadores ? 'ALL' : 'BRANCH',
        telefono: u.telefonoMovil || null,
        estatus: u.Bloqueado ? 'INACTIVO' : 'ACTIVO',
      },
    });
    usrCount++;
  }
  console.log(`✓ Usuarios reales migrados: ${usrCount}`);

  // 3. DISTRIBUIDORES (Top 1,500 activos/recientes)
  const dvsSql = querySqlServerJson<{
    DistribuidorID: number;
    NumeroDist: number;
    PersonaID: number;
    NombreCompleto: string;
    CURP?: string;
    Telefono?: string;
    Direccion?: string;
    Sucursal: string;
    Coordinador: string;
    Nivel: string;
    Estatus: string;
    LineaCredito: number;
    SaldoActual: number;
    LineaCreditoDisponible: number;
    NoCreditosActivos: number;
    monedero: number;
    FechaAlta?: string;
    puedeUsarApp?: boolean;
  }>(`
    SELECT TOP 1500
      d.DistribuidorID,
      ISNULL(d.NumeroDist, d.DistribuidorID) AS NumeroDist,
      d.PersonaID,
      LTRIM(RTRIM(ISNULL(p.NombreCompleto, ISNULL(p.Nombre,'') + ' ' + ISNULL(p.ApellidoPaterno,'') + ' ' + ISNULL(p.ApellidoMaterno,'')))) AS NombreCompleto,
      ISNULL(p.CURP, '') AS CURP,
      ISNULL(NULLIF(p.TelefonoMovil,''), ISNULL(p.celular,'')) AS Telefono,
      ISNULL(p.ADireccion, '') AS Direccion,
      ISNULL(s.Sucursal, 'SALTILLO') AS Sucursal,
      ISNULL(c.Coordinador, 'SIN COORDINADOR') AS Coordinador,
      ISNULL(n.DistribuidorNivel, 'BRONCE') AS Nivel,
      ISNULL(e.DistribuidoresEstatus, 'ACTIVO') AS Estatus,
      CAST(ISNULL(d.LineaCredito, 0) AS FLOAT) AS LineaCredito,
      CAST(ISNULL(d.SaldoActual, 0) AS FLOAT) AS SaldoActual,
      CAST(ISNULL(d.LineaCreditoDisponible, 0) AS FLOAT) AS LineaCreditoDisponible,
      ISNULL(d.NoCreditosActivos, 0) AS NoCreditosActivos,
      CAST(ISNULL(d.monedero, 0) AS INT) AS monedero,
      d.FechaHoraRegistro AS FechaAlta,
      ISNULL(e.puedeUsarApp, 1) AS puedeUsarApp
    FROM dbo.CreditosDistribuidores d
    INNER JOIN dbo.Personas p ON d.PersonaID = p.PersonaID
    LEFT JOIN dbo.CreditosCoordinadores c ON d.CoordinadorID = c.CoordinadorID
    LEFT JOIN dbo.Sucursales s ON c.SucursalID = s.SucursalID
    LEFT JOIN dbo.CreditosDistribuidoresNiveles n ON d.DistribuidorNivelID = n.DistribuidorNivelID
    LEFT JOIN dbo.CreditosDistribuidoresEstatus e ON d.DistribuidoresEstatusID = e.DistribuidoresEstatusID
    ORDER BY d.SaldoActual DESC, d.DistribuidorID DESC
  `);

  // Clear mock seed rows from Distribuidor/Persona/Credito so real production data takes center stage
  await prisma.distribuidor.deleteMany();
  await prisma.credito.deleteMany();
  await prisma.persona.deleteMany();

  const seenNoDist = new Set<number>();
  const coreDistribuidores: Record<string, unknown>[] = [];
  const dvCreateBatch = [];

  for (const d of dvsSql) {
    const noDist = Number(d.NumeroDist || d.DistribuidorID);
    if (!noDist || seenNoDist.has(noDist)) continue;
    seenNoDist.add(noDist);
    const dvObj = {
      noDist,
      nombreDistribuidor: (d.NombreCompleto || `DISTRIBUIDORA #${noDist}`).toUpperCase(),
      sucursal: (d.Sucursal || 'SALTILLO').toUpperCase(),
      zona: 'ZONA REAL',
      subzona: (d.Sucursal || 'SALTILLO').toUpperCase(),
      coordinador: (d.Coordinador || 'SIN COORDINADOR').toUpperCase(),
      genero: 'FEMENINO' as const,
      estatus: mapEstatusDv(d.Estatus),
      nivel: mapNivel(d.Nivel),
      personaId: d.PersonaID,
      curp: (d.CURP || `DV${noDist}000000`).toUpperCase(),
      telefono: d.Telefono || '',
      creditoLimite: Number(d.LineaCredito || 0),
      saldoActual: Number(d.SaldoActual || 0),
      disponible: Math.max(0, Number(d.LineaCreditoDisponible || 0)),
      lineaLanaTienda: 15000,
      disponibleLanaTienda: 15000,
      lineaPersonal: 10000,
      disponiblePersonal: 10000,
      tieneLanaApp: Boolean(d.puedeUsarApp),
      fechaAlta: fmtDate(d.FechaAlta) || '18/11/2026',
      direccion: d.Direccion || '',
      lanapuntos: Number(d.monedero || 0),
      valesActivos: Number(d.NoCreditosActivos || 0),
    };
    if (coreDistribuidores.length < 250) coreDistribuidores.push(dvObj);
    dvCreateBatch.push({
      noDist: dvObj.noDist,
      nombreDistribuidor: dvObj.nombreDistribuidor,
      sucursal: dvObj.sucursal,
      zona: dvObj.zona,
      subzona: dvObj.subzona,
      coordinador: dvObj.coordinador,
      estatus: dvObj.estatus,
      nivel: dvObj.nivel,
      personaId: dvObj.personaId,
      curp: dvObj.curp,
      telefono: dvObj.telefono,
      creditoLimite: dvObj.creditoLimite,
      saldoActual: dvObj.saldoActual,
      disponible: dvObj.disponible,
      lineaLanaTienda: dvObj.lineaLanaTienda,
      disponibleLanaTienda: dvObj.disponibleLanaTienda,
      lineaPersonal: dvObj.lineaPersonal,
      disponiblePersonal: dvObj.disponiblePersonal,
      tieneLanaApp: dvObj.tieneLanaApp,
      lanapuntos: dvObj.lanapuntos,
      payload: dvObj as unknown as object,
    });
  }

  for (let i = 0; i < dvCreateBatch.length; i += 250) {
    await prisma.distribuidor.createMany({ data: dvCreateBatch.slice(i, i + 250), skipDuplicates: true });
  }
  console.log(`✓ Distribuidores reales migrados a PostgreSQL: ${dvCreateBatch.length} (top ${coreDistribuidores.length} en CoreSync)`);

  // 4. PERSONAS (Top 2,500 más recientes + DVs)
  const personasSql = querySqlServerJson<{
    PersonaID: number;
    Nombre: string;
    ApellidoPaterno: string;
    ApellidoMaterno?: string;
    FechaNacimiento?: string;
    CURP?: string;
    RFC?: string;
    SexoID?: string;
    Telefono?: string;
    Direccion?: string;
    CorreoElectronico?: string;
    CodigoPostal?: string;
    ACiudad?: string;
    pagareCantidad?: number;
    Observaciones?: string;
    DistribuidorID?: number;
    NumeroDist?: number;
  }>(`
    SELECT TOP 2500
      p.PersonaID,
      ISNULL(p.Nombre, '') AS Nombre,
      ISNULL(p.ApellidoPaterno, '') AS ApellidoPaterno,
      ISNULL(p.ApellidoMaterno, '') AS ApellidoMaterno,
      p.FechaNacimiento,
      ISNULL(p.CURP, '') AS CURP,
      ISNULL(p.RFC, '') AS RFC,
      ISNULL(CAST(p.SexoID AS VARCHAR(20)), 'F') AS SexoID,
      ISNULL(NULLIF(p.TelefonoMovil,''), ISNULL(p.celular,'')) AS Telefono,
      ISNULL(p.ADireccion, '') AS Direccion,
      ISNULL(p.CorreoElectronico, '') AS CorreoElectronico,
      ISNULL(p.CodigoPostal, '') AS CodigoPostal,
      ISNULL(p.ACiudad, '') AS ACiudad,
      CAST(ISNULL(p.pagareCantidad, 0) AS FLOAT) AS pagareCantidad,
      ISNULL(p.Observaciones, '') AS Observaciones,
      d.DistribuidorID,
      d.NumeroDist
    FROM dbo.Personas p
    LEFT JOIN dbo.CreditosDistribuidores d ON d.PersonaID = p.PersonaID
    ORDER BY CASE WHEN d.DistribuidorID IS NOT NULL THEN 0 ELSE 1 END, p.PersonaID DESC
  `);

  const usedCurps = new Set<string>();
  const corePersonas: Record<string, unknown>[] = [];
  const perCreateBatch = [];

  for (const p of personasSql) {
    let curpClean = (p.CURP || '').trim().toUpperCase();
    if (!curpClean || usedCurps.has(curpClean)) {
      curpClean = curpClean ? `${curpClean}-${p.PersonaID}` : `SIN-CURP-${p.PersonaID}`;
    }
    usedCurps.add(curpClean);
    const isDv = Boolean(p.DistribuidorID);
    const perObj = {
      personaId: p.PersonaID,
      nombre: (p.Nombre || 'SIN NOMBRE').toUpperCase(),
      apellidoPaterno: (p.ApellidoPaterno || '').toUpperCase(),
      apellidoMaterno: (p.ApellidoMaterno || '').toUpperCase(),
      fechaNacimiento: fmtDate(p.FechaNacimiento) || '01/01/1985',
      categoria: isDv ? ('DV' as const) : ('CF' as const),
      pagareEstatusId: (p.pagareCantidad || 0) > 0 ? ('FIRMADO EN BLANCO' as const) : ('NO DEFINIDO' as const),
      pagareCantidad: Number(p.pagareCantidad || 0),
      curp: curpClean,
      rfc: (p.RFC || curpClean.slice(0, 10)).toUpperCase(),
      sexoId: String(p.SexoID || '').toUpperCase().startsWith('M') || String(p.SexoID) === '1' ? ('MASCULINO' as const) : ('FEMENINO' as const),
      buroInternoEstatus: 'NORMAL' as const,
      observaciones: p.Observaciones || '',
      isDistribuidor: isDv,
      distribuidorId: p.NumeroDist || p.DistribuidorID || undefined,
      telefono: p.Telefono || '',
      direccion: p.Direccion || '',
      email: p.CorreoElectronico || '',
      codigoPostal: p.CodigoPostal || '',
      localidad: p.ACiudad || '',
    };
    if (corePersonas.length < 250) corePersonas.push(perObj);
    perCreateBatch.push({
      personaId: perObj.personaId,
      nombre: perObj.nombre,
      apellidoPaterno: perObj.apellidoPaterno,
      apellidoMaterno: perObj.apellidoMaterno,
      curp: perObj.curp,
      rfc: perObj.rfc,
      categoria: perObj.categoria,
      telefono: perObj.telefono || null,
      direccion: perObj.direccion || null,
      buroInternoEstatus: perObj.buroInternoEstatus,
      pagareEstatusId: perObj.pagareEstatusId,
      pagareCantidad: perObj.pagareCantidad,
      isDistribuidor: perObj.isDistribuidor,
      distribuidorId: perObj.distribuidorId || null,
      payload: perObj as unknown as object,
    });
  }

  for (let i = 0; i < perCreateBatch.length; i += 250) {
    await prisma.persona.createMany({ data: perCreateBatch.slice(i, i + 250), skipDuplicates: true });
  }
  console.log(`✓ Personas reales migradas a PostgreSQL: ${perCreateBatch.length} (top ${corePersonas.length} en CoreSync)`);

  // 5. CRÉDITOS (Top 2,000 más recientes activos/recientes)
  const creditosSql = querySqlServerJson<{
    CreditoID: number;
    ValeCanje?: number;
    NumeroDist: number;
    DistribuidorNombre: string;
    ClienteNombre: string;
    Capital: number;
    SaldoActual: number;
    DiasAtraso: number;
    Plazos: number;
    Estatus: string;
    Sucursal: string;
    FechaHoraRegistro?: string;
  }>(`
    SELECT TOP 2000
      cr.CreditoID,
      cr.ValeCanje,
      ISNULL(d.NumeroDist, ISNULL(d.DistribuidorID, 0)) AS NumeroDist,
      LTRIM(RTRIM(ISNULL(pd.NombreCompleto, 'DISTRIBUIDOR'))) AS DistribuidorNombre,
      LTRIM(RTRIM(ISNULL(pc.NombreCompleto, 'CLIENTE'))) AS ClienteNombre,
      CAST(ISNULL(cr.Capital, 0) AS FLOAT) AS Capital,
      CAST(ISNULL(cr.SaldoActual, 0) AS FLOAT) AS SaldoActual,
      ISNULL(cr.DiasAtraso, 0) AS DiasAtraso,
      ISNULL(cr.Plazos, 12) AS Plazos,
      ISNULL(ce.Estatus, 'ACTIVO') AS Estatus,
      ISNULL(s.Sucursal, 'SALTILLO') AS Sucursal,
      cr.FechaHoraRegistro
    FROM dbo.Creditos cr
    LEFT JOIN dbo.CreditosContratos ct ON cr.ContratoID = ct.ContratoID
    LEFT JOIN dbo.CreditosDistribuidores d ON ct.DistribuidorID = d.DistribuidorID
    LEFT JOIN dbo.Personas pd ON d.PersonaID = pd.PersonaID
    LEFT JOIN dbo.Personas pc ON cr.PersonaID = pc.PersonaID
    LEFT JOIN dbo.CreditosEstatus ce ON cr.EstatusID = ce.EstatusID
    LEFT JOIN dbo.CreditosCoordinadores co ON d.CoordinadorID = co.CoordinadorID
    LEFT JOIN dbo.Sucursales s ON co.SucursalID = s.SucursalID
    ORDER BY cr.CreditoID DESC
  `);

  const coreCreditos: Record<string, unknown>[] = [];
  const crCreateBatch = [];
  for (const cr of creditosSql) {
    const obj = {
      creditoId: `CR-${cr.CreditoID}`,
      noVale: cr.ValeCanje ? `V-${cr.ValeCanje}` : `CR-${cr.CreditoID}`,
      noDist: Number(cr.NumeroDist || 0),
      distribuidorNombre: (cr.DistribuidorNombre || 'DISTRIBUIDOR').toUpperCase(),
      clienteNombre: (cr.ClienteNombre || 'CLIENTE').toUpperCase(),
      monto: Number(cr.Capital || 0),
      saldo: Number(cr.SaldoActual || 0),
      estatus: mapEstatusCredito(cr.Estatus, cr.DiasAtraso || 0),
      fechaOtorgamiento: fmtDate(cr.FechaHoraRegistro) || '18/11/2026',
      quincenasPlazo: Number(cr.Plazos || 12),
      sucursal: (cr.Sucursal || 'SALTILLO').toUpperCase(),
    };
    if (coreCreditos.length < 250) coreCreditos.push(obj);
    crCreateBatch.push({
      ...obj,
      payload: obj as unknown as object,
    });
  }
  for (let i = 0; i < crCreateBatch.length; i += 250) {
    await prisma.credito.createMany({ data: crCreateBatch.slice(i, i + 250), skipDuplicates: true });
  }
  console.log(`✓ Créditos reales migrados a PostgreSQL: ${crCreateBatch.length}`);

  // 6. CUENTAS BANCARIAS (Todas las 18 reales)
  const cuentasSql = querySqlServerJson<{
    CuentaID: number;
    Cuenta: string;
    NombreCuenta: string;
    Banco: string;
    activa?: boolean;
    PuedeDispersar?: boolean;
  }>(`
    SELECT bc.CuentaID, ISNULL(bc.Cuenta, '') AS Cuenta, ISNULL(bc.NombreCuenta, '') AS NombreCuenta,
           ISNULL(b.Banco, 'BANCO') AS Banco, bc.activa, bc.PuedeDispersar
    FROM dbo.BancosCuentas bc
    LEFT JOIN dbo.Bancos b ON bc.BancoID = b.BancoID
    ORDER BY bc.CuentaID
  `);
  await prisma.cuentaBancaria.deleteMany();
  for (const c of cuentasSql) {
    await prisma.cuentaBancaria.create({
      data: {
        id: `cta-sql-${c.CuentaID}`,
        clave: `CTA-${String(c.CuentaID).padStart(2, '0')}`,
        banco: c.Banco.trim(),
        alias: (c.NombreCuenta || c.Cuenta || `Cuenta ${c.CuentaID}`).trim(),
        numeroCuenta: c.Cuenta.trim() || `CTA-${c.CuentaID}`,
        clabe: c.Cuenta.trim() || 'N/A',
        sucursal: 'CORPORATIVO',
        tipo: c.PuedeDispersar ? 'DISPERSION' : 'CONCENTRADORA',
        saldoActual: 0,
        estatus: c.activa === false ? 'INACTIVA' : 'ACTIVA',
      },
    });
  }
  console.log(`✓ Cuentas Bancarias reales migradas: ${cuentasSql.length}`);

  // 7. MOVIMIENTOS BANCARIOS (Últimos 400)
  const movsSql = querySqlServerJson<{
    MovimientoID: number;
    CuentaID: number;
    NombreCuenta: string;
    FechaAfectacion?: string;
    Importe: number;
    Observaciones?: string;
    RefApl?: string;
    cancelacion?: number;
  }>(`
    SELECT TOP 400
      m.MovimientoID, m.CuentaID, ISNULL(bc.NombreCuenta, 'CUENTA') AS NombreCuenta,
      m.FechaAfectacion, CAST(ISNULL(m.Importe, 0) AS FLOAT) AS Importe,
      ISNULL(CAST(m.Observaciones AS NVARCHAR(250)), '') AS Observaciones,
      ISNULL(CAST(m.RefApl AS NVARCHAR(100)), '') AS RefApl,
      0 AS cancelacion
    FROM dbo.BancosMovimientos m
    LEFT JOIN dbo.BancosCuentas bc ON m.CuentaID = bc.CuentaID
    ORDER BY m.MovimientoID DESC
  `);
  await prisma.movimientoBanco.deleteMany();
  await prisma.movimientoBanco.createMany({
    data: movsSql.map((m) => ({
      id: `mov-sql-${m.MovimientoID}`,
      folio: `MV-${m.MovimientoID}`,
      fecha: fmtDate(m.FechaAfectacion) || '18/11/2026',
      cuentaId: `cta-sql-${m.CuentaID}`,
      cuentaAlias: m.NombreCuenta,
      tipo: m.Importe >= 0 ? 'INGRESO' : 'EGRESO',
      rubro: m.Importe >= 0 ? 'COBRANZA_BANCO' : 'EGRESO_OPERATIVO',
      sucursal: 'CORPORATIVO',
      concepto: (m.Observaciones || 'Movimiento bancario Financial').slice(0, 220),
      referencia: m.RefApl || `MV-${m.MovimientoID}`,
      monto: Math.abs(m.Importe || 0),
      saldoPosterior: 0,
      usuario: 'dcLanAhora',
      estatus: m.cancelacion ? 'CANCELADO' : 'APLICADO',
    })),
    skipDuplicates: true,
  });
  console.log(`✓ Movimientos Bancarios reales migrados: ${movsSql.length}`);

  // 8. PAGOS STP (Últimos 400 → Pago + PagoConciliacion + CoreSync pagos)
  const stpSql = querySqlServerJson<{
    pagoId: number;
    rastreo?: string;
    beneficiario?: string;
    contraparte?: string;
    ctaBeneficiario?: string;
    institucion?: string;
    monto: number;
    fechaOperacion?: string;
    RefSistema?: string;
  }>(`
    SELECT TOP 400
      pagoId, ISNULL(rastreo, '') AS rastreo, ISNULL(beneficiario, '') AS beneficiario,
      ISNULL(contraparte, '') AS contraparte, ISNULL(ctaBeneficiario, '') AS ctaBeneficiario,
      ISNULL(institucion, 'STP') AS institucion, CAST(ISNULL(monto, 0) AS FLOAT) AS monto,
      fechaOperacion, ISNULL(RefSistema, '') AS RefSistema
    FROM dbo.pagosSTP
    ORDER BY pagoId DESC
  `);
  await prisma.pago.deleteMany();
  await prisma.pagoConciliacion.deleteMany();
  await prisma.dispersionStp.deleteMany();

  const corePagos = stpSql.slice(0, 100).map((s) => ({
    id: `stp-pag-${s.pagoId}`,
    referencia: String(s.rastreo || s.RefSistema || `STP-${s.pagoId}`),
    medioPago: 'STP_SPEI' as const,
    noDist: Number(String(s.RefSistema || '').replace(/\D/g, '').slice(0, 5)) || 1002,
    distribuidorNombre: String(s.beneficiario || s.contraparte || 'DISTRIBUIDOR STP').toUpperCase(),
    monto: Number(s.monto || 0),
    comision: 0,
    fechaPago: fmtDate(s.fechaOperacion) || '18/11/2026',
    estatus: 'APLICADO' as const,
  }));

  const coreDispersiones = stpSql.slice(0, 100).map((s) => ({
    id: `disp-sql-${s.pagoId}`,
    folioSTP: `STP-${s.pagoId}`,
    claveRastreo: String(s.rastreo || `STP${s.pagoId}`),
    creditoId: String(s.RefSistema || `STP-${s.pagoId}`),
    beneficiario: String(s.beneficiario || s.contraparte || 'BENEFICIARIO STP').toUpperCase(),
    curp: '',
    clabe: String(s.ctaBeneficiario || '646180157000000004'),
    banco: String(s.institucion || 'STP SPEI'),
    monto: Number(s.monto || 0),
    fechaHora: fmtDate(s.fechaOperacion) || '18/11/2026',
    estatus: 'LIQUIDADO' as const,
    concepto: `Operación STP #${s.pagoId}`,
  }));

  await prisma.pago.createMany({
    data: stpSql.map((s) => ({
      id: `stp-pag-${s.pagoId}`,
      folio: String(s.rastreo || `STP-${s.pagoId}`),
      noDist: Number(String(s.RefSistema || '').replace(/\D/g, '').slice(0, 5)) || 0,
      distribuidorNombre: String(s.beneficiario || s.contraparte || 'STP').toUpperCase().slice(0, 120),
      monto: Number(s.monto || 0),
      medioPago: 'STP_SPEI',
      referencia: String(s.rastreo || s.RefSistema || `STP-${s.pagoId}`),
      fechaHora: fmtDate(s.fechaOperacion) || '18/11/2026',
      estatus: 'APLICADO',
    })),
    skipDuplicates: true,
  });

  await prisma.pagoConciliacion.createMany({
    data: stpSql.map((s) => ({
      id: `conc-stp-${s.pagoId}`,
      canal: 'STP',
      referencia: String(s.rastreo || `STP-${s.pagoId}`),
      fechaPago: fmtDate(s.fechaOperacion) || '18/11/2026',
      noDist: Number(String(s.RefSistema || '').replace(/\D/g, '').slice(0, 5)) || 0,
      distribuidorNombre: String(s.beneficiario || s.contraparte || 'STP').toUpperCase().slice(0, 120),
      sucursal: 'CORPORATIVO',
      monto: Number(s.monto || 0),
      comisionCanal: 0,
      estatus: 'APLICADO',
      archivoOrigen: 'dcLanAhora.dbo.pagosSTP',
    })),
    skipDuplicates: true,
  });

  await prisma.dispersionStp.createMany({
    data: coreDispersiones,
    skipDuplicates: true,
  });
  console.log(`✓ Pagos/Conciliación STP reales migrados: ${stpSql.length}`);

  // 9. VALERAS (Últimas 300)
  const valerasSql = querySqlServerJson<{
    CreditosDistribuidorValeraID: number;
    DistribuidorID: number;
    NumeroDist?: number;
    DistribuidorNombre?: string;
    FolioInicial: number;
    FolioFinal: number;
    Cancelado?: boolean;
    Activo?: boolean;
    Fecha?: string;
  }>(`
    SELECT TOP 300
      v.CreditosDistribuidorValeraID, v.DistribuidorID,
      ISNULL(d.NumeroDist, v.DistribuidorID) AS NumeroDist,
      LTRIM(RTRIM(ISNULL(p.NombreCompleto, 'DISTRIBUIDORA'))) AS DistribuidorNombre,
      ISNULL(v.FolioInicial, 0) AS FolioInicial,
      ISNULL(v.FolioFinal, 0) AS FolioFinal,
      ISNULL(v.Cancelado, 0) AS Cancelado,
      ISNULL(v.Activo, 1) AS Activo,
      v.Fecha
    FROM dbo.CreditosDistribuidoresValera v
    LEFT JOIN dbo.CreditosDistribuidores d ON v.DistribuidorID = d.DistribuidorID
    LEFT JOIN dbo.Personas p ON d.PersonaID = p.PersonaID
    ORDER BY v.CreditosDistribuidorValeraID DESC
  `);
  await prisma.valera.deleteMany();
  await prisma.valera.createMany({
    data: valerasSql.map((v) => ({
      id: `val-sql-${v.CreditosDistribuidorValeraID}`,
      serie: `VL-${v.CreditosDistribuidorValeraID}`,
      folioInicial: Number(v.FolioInicial || 0),
      folioFinal: Number(v.FolioFinal || 0),
      cantidadVales: Math.max(1, Number(v.FolioFinal || 0) - Number(v.FolioInicial || 0) + 1),
      valesUsados: 0,
      valesCancelados: v.Cancelado ? 1 : 0,
      sucursal: 'LANAHORA',
      noDist: Number(v.NumeroDist || v.DistribuidorID || 0),
      distribuidorNombre: (v.DistribuidorNombre || '').toUpperCase(),
      estatus: v.Cancelado ? 'CANCELADA' : v.Activo ? 'ASIGNADA_DV' : 'AGOTADA',
      fechaRegistro: fmtDate(v.Fecha) || '18/11/2026',
    })),
    skipDuplicates: true,
  });
  console.log(`✓ Valeras reales migradas: ${valerasSql.length}`);

  // 10. NOTAS DE CONTRATO (Últimas 300)
  const notasSql = querySqlServerJson<{
    ContratoNotaId: number;
    ContratoId: number;
    NumeroDist?: number;
    DistribuidorNombre?: string;
    Nota?: string;
    FHRegistro?: string;
    latitud?: number;
    longitud?: number;
    promesaImporte?: number;
    promesaFechaCompromiso?: string;
  }>(`
    SELECT TOP 300
      n.ContratoNotaId, n.ContratoId,
      ISNULL(d.NumeroDist, ISNULL(d.DistribuidorID, 0)) AS NumeroDist,
      LTRIM(RTRIM(ISNULL(p.NombreCompleto, 'DISTRIBUIDORA'))) AS DistribuidorNombre,
      ISNULL(n.Nota, '') AS Nota, n.FHRegistro,
      TRY_CAST(n.latitud AS FLOAT) AS latitud,
      TRY_CAST(n.longitud AS FLOAT) AS longitud,
      TRY_CAST(n.promesaImporte AS FLOAT) AS promesaImporte,
      n.promesaFechaCompromiso
    FROM dbo.CreditosContratosNotas n
    LEFT JOIN dbo.CreditosContratos ct ON n.ContratoId = ct.ContratoID
    LEFT JOIN dbo.CreditosDistribuidores d ON ct.DistribuidorID = d.DistribuidorID
    LEFT JOIN dbo.Personas p ON d.PersonaID = p.PersonaID
    ORDER BY n.ContratoNotaId DESC
  `);
  await prisma.notaContrato.deleteMany();
  await prisma.notaContrato.createMany({
    data: notasSql.map((n) => ({
      id: `nota-sql-${n.ContratoNotaId}`,
      contratoId: n.ContratoId,
      noDist: Number(n.NumeroDist || 0),
      distribuidorNombre: (n.DistribuidorNombre || 'DISTRIBUIDORA').toUpperCase(),
      sucursal: 'LANAHORA',
      coordinador: 'GESTORÍA',
      tipoNota: n.promesaImporte ? 'PROMESA_PAGO' : 'COBRANZA',
      comentario: (n.Nota || 'Nota de seguimiento').slice(0, 500),
      usuario: 'dcLanAhora',
      fechaHora: fmtDate(n.FHRegistro) || '18/11/2026',
      lat: n.latitud || null,
      lng: n.longitud || null,
      montoPromesa: n.promesaImporte || null,
      fechaPromesa: n.promesaFechaCompromiso ? fmtDate(n.promesaFechaCompromiso) : null,
    })),
    skipDuplicates: true,
  });
  console.log(`✓ Notas de Contrato reales migradas: ${notasSql.length}`);

  // 11. SOLICITUDES DE BURÓ (Últimas 200)
  const buroSql = querySqlServerJson<{
    buroSolicitudId: number;
    personaId: number;
    NombreCompleto?: string;
    CURP?: string;
    RFC?: string;
    Telefono?: string;
    Sucursal?: string;
    autorizado?: boolean;
    rechazado?: boolean;
    smsConfirmado?: boolean;
  }>(`
    SELECT TOP 200
      b.buroSolicitudId, b.personaId,
      LTRIM(RTRIM(ISNULL(p.NombreCompleto, 'SOLICITANTE'))) AS NombreCompleto,
      ISNULL(p.CURP, '') AS CURP, ISNULL(p.RFC, '') AS RFC,
      ISNULL(NULLIF(p.TelefonoMovil,''), ISNULL(p.celular,'')) AS Telefono,
      ISNULL(s.Sucursal, 'SALTILLO') AS Sucursal,
      ISNULL(b.autorizado, 0) AS autorizado,
      ISNULL(b.rechazado, 0) AS rechazado,
      ISNULL(b.smsConfirmado, 0) AS smsConfirmado
    FROM dbo.buroSolicitudes b
    LEFT JOIN dbo.Personas p ON b.personaId = p.PersonaID
    LEFT JOIN dbo.Sucursales s ON b.sucursalId = s.SucursalID
    ORDER BY b.buroSolicitudId DESC
  `);
  await prisma.solicitudBuro.deleteMany();
  await prisma.solicitudBuro.createMany({
    data: buroSql.map((b) => ({
      id: `buro-sql-${b.buroSolicitudId}`,
      folio: `BC-${b.buroSolicitudId}`,
      personaId: b.personaId,
      nombreCompleto: (b.NombreCompleto || 'SOLICITANTE').toUpperCase(),
      curp: b.CURP || '',
      rfc: b.RFC || '',
      telefono: b.Telefono || '',
      sucursal: b.Sucursal || 'SALTILLO',
      tipoPersona: 'DISTRIBUIDOR',
      nipEnviado: true,
      nipConfirmado: Boolean(b.smsConfirmado),
      estatus: b.rechazado ? 'RECHAZADO' : b.autorizado ? 'DICTAMINADO' : 'CONSULTADO',
      dictamen: b.rechazado ? 'RECHAZADO' : b.autorizado ? 'APROBADO' : null,
      analista: 'Mesa de Crédito',
    })),
    skipDuplicates: true,
  });
  console.log(`✓ Solicitudes Buró reales migradas: ${buroSql.length}`);

  // 12. LANATIENDA PEDIDOS (Últimos 300 reales)
  const tiendaSql = querySqlServerJson<{
    ventaId: number;
    orderNumber?: string;
    customerOrderNumber?: string;
    personaId: number;
    ClienteNombre?: string;
    granTotal: number;
    plazo: number;
    sku?: string;
    name?: string;
    trackingCode?: string;
    status?: string;
  }>(`
    SELECT TOP 300
      v.ventaId, ISNULL(v.orderNumber, '') AS orderNumber,
      ISNULL(v.customerOrderNumber, '') AS customerOrderNumber,
      ISNULL(v.personaId, 0) AS personaId,
      LTRIM(RTRIM(ISNULL(p.NombreCompleto, 'CLIENTE LANATIENDA'))) AS ClienteNombre,
      CAST(ISNULL(v.granTotal, 0) AS FLOAT) AS granTotal,
      ISNULL(v.plazo, 16) AS plazo,
      ISNULL(d.sku, '') AS sku,
      ISNULL(d.name, 'Producto LanaTienda') AS name,
      ISNULL(d.trackingCode, '') AS trackingCode,
      ISNULL(d.status, 'ENTREGADO') AS status
    FROM dbo.tiendaWebVentas v
    OUTER APPLY (SELECT TOP 1 sku, name, trackingCode, status FROM dbo.tiendaWebVentasDetalle dt WHERE dt.ventaId = v.ventaId ORDER BY dt.ventaDetalleId) d
    LEFT JOIN dbo.Personas p ON v.personaId = p.PersonaID
    ORDER BY v.ventaId DESC
  `);
  await prisma.tiendaPedido.deleteMany();
  await prisma.tiendaPedido.createMany({
    data: tiendaSql.map((t) => ({
      id: `ltd-sql-${t.ventaId}`,
      folio: t.orderNumber || t.customerOrderNumber || `LTD-${t.ventaId}`,
      distribuidoraId: String(t.personaId || '1002'),
      clienteNombre: (t.ClienteNombre || 'CLIENTE LANATIENDA').toUpperCase(),
      sku: t.sku || `SKU-${t.ventaId}`,
      productoNombre: (t.name || 'Producto LanaTienda').slice(0, 200),
      precioContado: Number(t.granTotal || 0),
      pagoQuincenal: Number(((t.granTotal || 0) / Math.max(1, t.plazo || 16)).toFixed(2)),
      estatus: (t.status || 'ENTREGADO').toUpperCase().slice(0, 40),
      guiaEnvio: t.trackingCode || null,
      payload: t as unknown as object,
    })),
    skipDuplicates: true,
  });
  console.log(`✓ Pedidos LanaTienda reales migrados: ${tiendaSql.length}`);

  // 13. PARÁMETROS GLOBALES (Redacting secret/key/pass entries)
  const varsSql = querySqlServerJson<{ varName: string; varValue?: string }>(`
    SELECT varName, varValue FROM dbo.VariablesGlobales
    WHERE varName NOT LIKE '%PASS%' AND varName NOT LIKE '%SECRET%' AND varName NOT LIKE '%KEY%' AND varName NOT LIKE '%TOKEN%'
    ORDER BY varName
  `);
  for (const v of varsSql.slice(0, 80)) {
    if (!v.varName) continue;
    const key = String(v.varName).trim();
    const val = String(v.varValue ?? '').slice(0, 250);
    await prisma.parametroGlobal.upsert({
      where: { clave: key },
      update: { valor: val },
      create: {
        clave: key,
        categoria: 'CREDITO',
        descripcion: `Parámetro importado de dcLanAhora (${key})`,
        valor: val,
        editable: true,
        ultimaModificacion: '18/11/2026',
        modificadoPor: 'ETL dcLanAhora',
      },
    });
  }
  console.log(`✓ Parámetros globales importados: ${Math.min(80, varsSql.length)}`);

  // 14. ACTUALIZAR CoreSnapshot (`core_sync_v1`) CON DATOS REALES PARA SystemCore_LH UI
  const realSnapshot = {
    personas: corePersonas,
    distribuidores: coreDistribuidores,
    dispersiones: coreDispersiones,
    pagos: corePagos,
    creditos: coreCreditos,
    prospects: INITIAL_PROSPECTS,
    notifications: INITIAL_NOTIFICATIONS,
    notificationRules: DEFAULT_NOTIFICATION_RULES,
    mobileNotificationAccepted: false,
    clabesVirtuales: INITIAL_CLABES_VIRTUALES,
    speiInboundPagos: INITIAL_SPEI_INBOUND,
    lastUpdate: Date.now(),
  };

  await prisma.coreSnapshot.upsert({
    where: { key: 'core_sync_v1' },
    update: { data: realSnapshot as unknown as object },
    create: { key: 'core_sync_v1', data: realSnapshot as unknown as object },
  });

  console.log('\n✅ ETL COMPLETO: CoreSnapshot actualizado con tus datos reales de dcLanAhora (18 Nov 2026)!');
}

main()
  .catch((e) => {
    console.error('❌ Error en ETL:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
