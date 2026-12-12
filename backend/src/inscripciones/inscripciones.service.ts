import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
import { CreateInscripcionDto } from './dto/create-inscripcion.dto';

@Injectable()
export class InscripcionesService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async crear(usuarioId: string, dto: CreateInscripcionDto) {
    // 1. Comprobar que la actividad existe y obtener plazas_maximas
    const actRes = await this.pool.query(
      'SELECT id, titulo, plazas_maximas FROM actividades WHERE id = $1',
      [dto.actividad_id],
    );

    if (actRes.rows.length === 0) {
      throw new NotFoundException('Actividad no encontrada');
    }

    const actividad = actRes.rows[0];

    // 2. Evitar duplicados para el mismo usuario y actividad
    const dupRes = await this.pool.query(
      `SELECT id
       FROM inscripciones
       WHERE actividad_id = $1
         AND usuario_id = $2
         AND estado IS DISTINCT FROM 'CANCELADA'`,
      [dto.actividad_id, usuarioId],
    );

    if (dupRes.rows.length > 0) {
      throw new ConflictException('Ya estás inscrito en esta actividad');
    }

    // 3. Comprobar plazas máximas disponibles
    const countRes = await this.pool.query(
      `SELECT COUNT(*)::int AS total
       FROM inscripciones
       WHERE actividad_id = $1
         AND estado IS DISTINCT FROM 'CANCELADA'`,
      [dto.actividad_id],
    );

    const ocupadas = countRes.rows[0]?.total ?? 0;
    if (ocupadas >= actividad.plazas_maximas) {
      throw new BadRequestException('No quedan plazas disponibles en esta actividad');
    }

    // 4. Insertar inscripción con estado CONFIRMADA
    try {
      const insertRes = await this.pool.query(
        `INSERT INTO inscripciones (actividad_id, usuario_id, estado)
         VALUES ($1, $2, 'CONFIRMADA')
         RETURNING *`,
        [dto.actividad_id, usuarioId],
      );
      return insertRes.rows[0];
    } catch (err: any) {
      if (err?.code === '23505') {
        throw new ConflictException('Ya estás inscrito en esta actividad');
      }
      throw err;
    }
  }

  async listarMias(usuarioId: string) {
    const res = await this.pool.query(
      `SELECT i.id, i.actividad_id, i.usuario_id, i.estado, i.inscrito_en,
              a.titulo, a.fecha_inicio, a.plazas_maximas
       FROM inscripciones i
       JOIN actividades a ON a.id = i.actividad_id
       WHERE i.usuario_id = $1
       ORDER BY i.inscrito_en DESC`,
      [usuarioId],
    );
    return res.rows;
  }

  async listarPorActividad(actividadId: string) {
    const res = await this.pool.query(
      `SELECT i.id, i.actividad_id, i.usuario_id, i.estado, i.inscrito_en,
              u.nombre, u.email, u.rol
       FROM inscripciones i
       JOIN usuarios u ON u.id = i.usuario_id
       WHERE i.actividad_id = $1
       ORDER BY i.inscrito_en ASC`,
      [actividadId],
    );
    return res.rows;
  }

  async eliminar(
    inscripcionId: string,
    usuario: { id?: string; sub?: string; rol?: string },
  ) {
    const usuarioId = usuario.sub ?? usuario.id;

    const findRes = await this.pool.query(
      'SELECT id, usuario_id FROM inscripciones WHERE id = $1',
      [inscripcionId],
    );

    if (findRes.rows.length === 0) {
      throw new NotFoundException('Inscripción no encontrada');
    }

    if (usuario.rol !== 'ADMIN' && findRes.rows[0].usuario_id !== usuarioId) {
      throw new ForbiddenException('No puedes eliminar una inscripción de otro usuario');
    }

    await this.pool.query('DELETE FROM inscripciones WHERE id = $1', [inscripcionId]);
    return { deleted: true, id: inscripcionId };
  }
}