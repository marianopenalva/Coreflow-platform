import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Pool } from 'pg';

const ROLES_VALIDOS = ['ADMIN', 'ALUMNO'] as const;
type RolPermitido = (typeof ROLES_VALIDOS)[number];

@Injectable()
export class UsuariosService {
  constructor(@Inject('PG_POOL') private readonly pool: Pool) {}

  async listar() {
    const res = await this.pool.query(
      'SELECT id, nombre, email, rol FROM usuarios ORDER BY nombre ASC',
    );
    return res.rows;
  }

  async actualizarRol(id: string, rol: string) {
    const rolNormalizado = String(rol || '').toUpperCase() as RolPermitido;
    if (!ROLES_VALIDOS.includes(rolNormalizado)) {
      throw new BadRequestException('Rol no válido. Usa ADMIN o ALUMNO');
    }

    const res = await this.pool.query(
      'UPDATE usuarios SET rol = $1 WHERE id = $2 RETURNING id, nombre, email, rol',
      [rolNormalizado, id],
    );

    if (res.rowCount === 0) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return res.rows[0];
  }
}