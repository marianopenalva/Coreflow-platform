import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Pool } from 'pg';
import { CreateActividadDto } from './dto/create-actividad.dto';

@Injectable()
export class ActividadesService {
  constructor(@Inject('PG_POOL') private readonly pool: Pool) {}

  async listar() {
    const res = await this.pool.query(
      'SELECT * FROM actividades ORDER BY fecha_inicio ASC',
    );
    return res.rows;
  }

  async buscarPorId(id: string) {
    const res = await this.pool.query(
      'SELECT * FROM actividades WHERE id = $1',
      [id],
    );
    if (res.rowCount === 0) {
      throw new NotFoundException('Actividad no encontrada');
    }
    return res.rows[0];
  }

  async crear(dto: CreateActividadDto, usuarioId?: string) {
    const titulo = dto.titulo?.trim();
    if (!titulo) {
      throw new BadRequestException('El título es obligatorio');
    }

    const res = await this.pool.query(
      `INSERT INTO actividades (titulo, descripcion, fecha_inicio, plazas_maximas, creado_por)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        titulo,
        dto.descripcion ?? null,
        dto.fecha_inicio,
        dto.plazas_maximas,
        usuarioId ?? null,
      ],
    );

    return res.rows[0];
  }

  async eliminar(id: string) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM inscripciones WHERE actividad_id = $1', [id]);
      const res = await client.query(
        'DELETE FROM actividades WHERE id = $1 RETURNING id',
        [id],
      );
      await client.query('COMMIT');

      if (res.rowCount === 0) {
        throw new NotFoundException('Actividad no encontrada');
      }
      return { deleted: true, id: res.rows[0].id };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}