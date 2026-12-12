import { IsUUID } from 'class-validator';

export class CreateInscripcionDto {
  @IsUUID()
  actividad_id: string;
}