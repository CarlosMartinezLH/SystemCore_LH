// Tipos de dominio para paridad 100% con Financial (delcar-lanahora-v3) y APIs LanAhora

export type ValeraEstatus = 'EN_ALMACEN' | 'ASIGNADA_SUCURSAL' | 'ASIGNADA_DV' | 'AGOTADA' | 'CANCELADA';

export interface ValeraInventario {
  id: string;
  serie: string;
  folioInicial: number;
  folioFinal: number;
  cantidadVales: number;
  valesUsados: number;
  valesCancelados: number;
  sucursal: string;
  noDist?: number;
  distribuidorNombre?: string;
  estatus: ValeraEstatus;
  fechaRegistro: string;
  fechaAsignacion?: string;
  usuarioRegistra: string;
  notas?: string;
}

export interface SolicitudCambioDatos {
  id: string;
  personaId: number;
  nombrePersona: string;
  curp: string;
  sucursal: string;
  campoCambio: string;
  valorAnterior: string;
  valorNuevo: string;
  motivo: string;
  solicitadoPor: string;
  fechaSolicitud: string;
  estatus: 'PENDIENTE' | 'AUTORIZADA' | 'RECHAZADA';
  revisadoPor?: string;
  fechaRevision?: string;
  comentarioRevision?: string;
}

export interface ValeDigitalInfo {
  folio: string;
  noDist: number;
  distribuidorNombre: string;
  sucursal: string;
  nivelDV: string;
  lineaDisponibleDV: number;
  personaId: number;
  clienteNombre: string;
  clienteCurp: string;
  clienteTelefono: string;
  montoCapital: number;
  plazos: number;
  tasaQuincenal: number;
  cuotaQuincenal: number;
  seguroQuincenal: number;
  estatus: 'DISPONIBLE' | 'CANJEADO' | 'BLOQUEADO' | 'VENCIDO';
  fechaEmision: string;
  fechaVigencia: string;
  clabeCliente?: string;
  bancoCliente?: string;
}

export type EtapaDispersion4 = 'POR_MANDAR' | 'POR_AUDITAR' | 'POR_DISPERSAR' | 'FINALIZADO' | 'RECHAZADO';

export interface SolicitudDispersion {
  id: string;
  creditoId: string;
  folioVale: string;
  noDist: number;
  distribuidorNombre: string;
  clienteNombre: string;
  sucursal: string;
  monto: number;
  plazos: number;
  tipoDesembolso: 'STP_SPEI' | 'BANORTE' | 'PAYNET' | 'TARJETA';
  banco: string;
  clabe: string;
  etapa: EtapaDispersion4;
  fechaRegistro: string;
  usuarioRegistro: string;
  auditorAsignado?: string;
  documentosCompletos: boolean;
  claveRastreo?: string;
  observaciones?: string;
}

export interface SolicitudDigitalCredito {
  id: string;
  folioDigital: string;
  origen: 'LANAPP_DV' | 'MI_OFICINA_VIRTUAL' | 'WEB_PWA';
  noDist: number;
  distribuidorNombre: string;
  clienteNombre: string;
  clienteCurp: string;
  sucursal: string;
  monto: number;
  plazos: number;
  estatus: 'EN_TRANSITO' | 'PENDIENTE_FIRMA' | 'PENDIENTE_DOCS' | 'DESEMBOLSADO' | 'CANCELADA';
  fechaRegistro: string;
  ultimoEvento: string;
  documentos: { nombre: string; estatus: 'APROBADO' | 'PENDIENTE' | 'RECHAZADO' }[];
  logs: { fecha: string; evento: string; detalle: string }[];
}

export interface SolicitudBuroItem {
  id: string;
  folio: string;
  personaId: number;
  nombreCompleto: string;
  curp: string;
  rfc: string;
  telefono: string;
  sucursal: string;
  tipoPersona: 'DISTRIBUIDOR' | 'CLIENTE_FINAL' | 'AVAL';
  nipEnviado: boolean;
  nipConfirmado: boolean;
  nipCodigo?: string;
  estatus: 'PENDIENTE_NIP' | 'LISTO_CONSULTA' | 'CONSULTADO' | 'DICTAMINADO' | 'RECHAZADO';
  scoreBuro?: number;
  mopMaximo?: string;
  cuentasAbiertas?: number;
  saldoActualBuro?: number;
  saldoVencidoBuro?: number;
  perfilAsignado?: string;
  dictamen?: 'APROBADO' | 'CONDICIONADO' | 'RECHAZADO';
  analista: string;
  fechaSolicitud: string;
  fechaConsulta?: string;
  observaciones?: string;
}

export interface CreditoIndividualDetalle {
  creditoId: string;
  contratoId: number;
  noVale: string;
  noDist: number;
  distribuidorNombre: string;
  personaId: number;
  clienteNombre: string;
  sucursal: string;
  coordinador: string;
  producto: string;
  clasificacion: string;
  capital: number;
  interes: number;
  seguro: number;
  iva: number;
  importeTotal: number;
  abonos: number;
  saldoActual: number;
  saldoAtrasado: number;
  diasAtraso: number;
  plazos: number;
  plazosPagados: number;
  cuotaQuincenal: number;
  tipoDesembolso: 'STP_SPEI' | 'PAYNET' | 'BANORTE' | 'EFECTIVO';
  estatus: 'PROSPECTO' | 'ACTIVO' | 'SUSPENDIDO' | 'EN_MORA' | 'LIQUIDADO' | 'CANCELADO';
  fechaRegistro: string;
  fechaDesembolso: string;
  fechaPrimerPago: string;
  pagareEstatus: 'FIRMADO' | 'PENDIENTE' | 'DIGITAL';
  clabeDesembolso: string;
  bancoDesembolso: string;
}

export interface NotaContratoGlobal {
  id: string;
  contratoId: number;
  noDist: number;
  distribuidorNombre: string;
  sucursal: string;
  coordinador: string;
  tipoNota: 'COBRANZA' | 'PROMESA_PAGO' | 'VISITA_DOMICILIARIA' | 'LEGAL' | 'CONVENIO' | 'ADMINISTRATIVA';
  comentario: string;
  usuario: string;
  fechaHora: string;
  lat?: number;
  lng?: number;
  montoPromesa?: number;
  fechaPromesa?: string;
}

export interface MetaColocacionSucursal {
  id: string;
  sucursal: string;
  zona: string;
  periodo: string;
  metaColocacion: number;
  colocacionReal: number;
  metaDistribuidorasNuevas: number;
  distribuidorasNuevasReales: number;
  metaCobranzaPorc: number;
  cobranzaRealPorc: number;
}

// === BANCOS, CAJA Y CONCILIACIÓN ===

export interface CuentaBancariaSistema {
  id: string;
  clave: string;
  banco: string;
  alias: string;
  numeroCuenta: string;
  clabe: string;
  sucursal: string;
  tipo: 'CONCENTRADORA' | 'DISPERSION' | 'CAJA_SUCURSAL' | 'CORRESPONSAL';
  saldoActual: number;
  estatus: 'ACTIVA' | 'INACTIVA';
}

export interface MovimientoBancario {
  id: string;
  folio: string;
  fecha: string;
  cuentaId: string;
  cuentaAlias: string;
  tipo: 'INGRESO' | 'EGRESO' | 'TRASPASO';
  rubro: string;
  sucursal: string;
  concepto: string;
  referencia: string;
  monto: number;
  saldoPosterior: number;
  usuario: string;
  estatus: 'APLICADO' | 'CANCELADO';
}

export interface CorteCajaRegistro {
  id: string;
  folio: string;
  fecha: string;
  sucursal: string;
  cuentaCaja: string;
  cajero: string;
  totalEfectivoContado: number;
  totalSistemaEsperado: number;
  diferencia: number;
  denominaciones: { valor: number; cantidad: number }[];
  estatus: 'CERRADO' | 'CANCELADO';
  polizaGenerada: boolean;
}

export type CanalConciliacion = 'PAYNET' | 'PAYCASH' | 'BANORTE' | 'BBVA_COM' | 'BBVA_NC' | 'OXXO' | 'RPMMX' | 'STP';

export interface PagoConciliacionItem {
  id: string;
  canal: CanalConciliacion;
  referencia: string;
  fechaPago: string;
  fechaCarga: string;
  noDist: number;
  distribuidorNombre: string;
  sucursal: string;
  monto: number;
  comisionCanal: number;
  estatus: 'APLICADO' | 'PENDIENTE' | 'ERROR_REFERENCIA';
  archivoOrigen: string;
  loteId?: string;
}

export interface LoteDispersionBanco {
  id: string;
  folioLote: string;
  fechaCreacion: string;
  banco: string;
  cuentaOrigen: string;
  totalRegistros: number;
  montoTotal: number;
  estatus: 'GENERADO' | 'ENVIADO_BANCO' | 'CONFIRMADO' | 'CON_RECHAZOS';
  usuario: string;
  archivoLayout: string;
}

// === SISTEMA, CATÁLOGOS MAESTROS, COMUNICACIONES Y CMS ===

export interface ParametroSistema {
  clave: string;
  categoria: 'CREDITO' | 'COBRANZA' | 'SEGURIDAD' | 'INTEGRACIONES' | 'REPORTES';
  descripcion: string;
  valor: string;
  editable: boolean;
  ultimaModificacion: string;
  modificadoPor: string;
}

export interface CodigoAutorizacionSistema {
  id: string;
  codigo: string;
  tipo: 'DESCUENTO_EXTRA' | 'AUMENTO_LINEA' | 'QUITAR_CASTIGO' | 'CAMBIO_TARJETA' | 'LIQUIDACION_CONVENIO';
  noDist: number;
  distribuidorNombre: string;
  sucursal: string;
  porcentaje?: number;
  monto?: number;
  motivo: string;
  solicitadoPor: string;
  fechaSolicitud: string;
  estatus: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO' | 'USADO';
  resueltoPor?: string;
}

export interface AccesoSistemaAudit {
  id: string;
  usuario: string;
  nombreCompleto: string;
  perfil: string;
  sucursal: string;
  ip: string;
  fechaHora: string;
  resultado: 'EXITOSO' | 'FALLIDO' | 'BLOQUEADO';
  mfaUsado: 'TOTP' | 'EMAIL_OTP' | 'PASSKEY' | 'NINGUNO';
  ubicacion: string;
}

export interface SmsRegistro {
  id: string;
  fechaHora: string;
  destinatario: string;
  telefono: string;
  tipoDestinatario: 'DISTRIBUIDOR' | 'CLIENTE_FINAL';
  noDist?: number;
  sucursal: string;
  mensaje: string;
  estatus: 'ENTREGADO' | 'ENVIADO' | 'FALLIDO';
  proveedor: 'BOTMAKER' | 'TWILIO' | 'CALIXTA';
}

export interface EncuestaTelefonicaItem {
  id: string;
  campania: string;
  personaId: number;
  clienteNombre: string;
  telefono: string;
  noDist: number;
  distribuidorNombre: string;
  sucursal: string;
  estatusLlamada: 'PENDIENTE' | 'CONTESTADA' | 'NO_CONTESTA' | 'NUMERO_INCORRECTO' | 'REPROGRAMADA';
  calificacionServicio?: number;
  confirmaRecepcionDinero?: boolean;
  observacion?: string;
  agente?: string;
  fechaActualizacion?: string;
}

export interface CondicionProducto {
  id: string;
  producto: string;
  clasificacion: string;
  plazoMin: number;
  plazoMax: number;
  tasaQuincenalPorc: number;
  seguroQuincenal: number;
  montoMin: number;
  montoMax: number;
  nivelMinimo: 'BRONCE' | 'PLATA' | 'ORO' | 'DIAMANTE';
  activo: boolean;
}

export interface PoliticaEdad {
  id: string;
  perfil: 'CLIENTE_FINAL' | 'DISTRIBUIDOR' | 'AVAL' | 'CREDITO_PERSONAL_DV';
  edadMinima: number;
  edadMaxima: number;
  requiereAvalDesdeEdad: number;
  activo: boolean;
}

export interface EmpresaPos {
  id: string;
  clave: string;
  razonSocial: string;
  sucursal: string;
  ipAutorizada: string;
  usuariosActivos: number;
  estatus: 'ACTIVA' | 'SUSPENDIDA';
}

export interface TiendaCmsBanner {
  id: string;
  titulo: string;
  tipo: 'BANNER_WEB' | 'POPUP_INICIO' | 'ANUNCIO_MOVIL';
  categoriaDestino: string;
  urlDestino: string;
  gradiente: string;
  activo: boolean;
  orden: number;
  vigenciaHasta: string;
}
