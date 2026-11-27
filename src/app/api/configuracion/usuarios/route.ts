import { NextResponse } from 'next/server';
import { configuracionStore } from '@/lib/store/configuracionStore';
import { requireAuth } from '@/lib/auth/serverAuth';
import { withPrismaSafe } from '@/lib/db/prisma';

const ADMIN_ROLES = ['ADMIN', 'DIRECTOR_GENERAL', 'ADMINISTRADOR'];

export async function GET(req: Request) {
  try {
    const auth = requireAuth(req);
    if (!auth.ok) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const dbUsuarios = await withPrismaSafe(async (db) => {
      const rows = await db.usuarioInstitucional.findMany({ orderBy: { nombre: 'asc' } });
      if (rows.length === 0) return null;
      return rows.map((u, idx) => ({
        id: u.id,
        usuarioIdNum: idx + 1,
        name: u.nombre,
        username: u.email.split('@')[0],
        email: u.email,
        puesto: u.puesto || u.rol,
        role: u.rol,
        roleLabel: u.puesto || u.rol,
        branch: u.sucursal,
        branchScope: u.alcance as 'ALL' | 'BRANCH',
        telefono: u.telefono || '',
        estatus: u.estatus as 'ACTIVO' | 'INACTIVO',
        todosLosCoordinadores: u.alcance === 'ALL',
      }));
    }, null);

    const usuarios = dbUsuarios || configuracionStore.getUsuarios();
    return NextResponse.json({ success: true, usuarios, source: dbUsuarios ? 'postgresql' : 'memory' });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Error al obtener usuarios' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const auth = requireAuth(req, ADMIN_ROLES);
    if (!auth.ok) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const body = await req.json();
    const {
      name,
      email,
      role,
      roleLabel,
      branch,
      branchScope,
      telefono,
      puesto,
      estatus,
      allowedModules,
      permissions,
      password,
    } = body;

    if (!name || !email || !branch) {
      return NextResponse.json(
        { success: false, error: 'Nombre, correo y sucursal requeridos' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.endsWith('@lanahora.com') && !cleanEmail.endsWith('@lanahora.com.mx')) {
      return NextResponse.json(
        { success: false, error: 'El correo debe pertenecer estrictamente al dominio institucional (@lanahora.com)' },
        { status: 400 }
      );
    }

    const nuevo = configuracionStore.crearUsuario({
      name: name.trim().toUpperCase(),
      email: email.trim().toLowerCase(),
      puesto: puesto || roleLabel || 'Colaborador Institucional',
      role: role || 'ASESOR_CAMPO',
      roleLabel: roleLabel || 'Asesor de Campo',
      branch: branch.trim(),
      branchScope: branchScope || 'BRANCH',
      telefono: telefono || '',
      estatus: estatus || 'ACTIVO',
      allowedModules: allowedModules || [],
      permissions: permissions || undefined,
      password: password || 'lanahora2026',
    });

    return NextResponse.json({ success: true, usuario: nuevo });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Error al crear usuario' },
      { status: 500 }
    );
  }
}
