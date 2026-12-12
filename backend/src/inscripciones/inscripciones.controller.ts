import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { CreateInscripcionDto } from './dto/create-inscripcion.dto';
import { InscripcionesService } from './inscripciones.service';
// Ajusta estas rutas si en tu auth tienen otro nombre de archivo:
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('inscripciones')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InscripcionesController {
  constructor(private readonly inscripcionesService: InscripcionesService) {}

  @Post()
  @Roles('ALUMNO')
  crear(@Req() req: any, @Body() dto: CreateInscripcionDto) {
    const usuarioId = req.user?.sub ?? req.user?.id ?? req.user?.userId;
    return this.inscripcionesService.crear(usuarioId, dto);
  }

  @Get('mias')
  @Roles('ALUMNO')
  listarMias(@Req() req: any) {
    const usuarioId = req.user?.sub ?? req.user?.id ?? req.user?.userId;
    return this.inscripcionesService.listarMias(usuarioId);
  }

  @Get('actividad/:actividadId')
  @Roles('ADMIN')
  listarPorActividad(@Param('actividadId', ParseUUIDPipe) actividadId: string) {
    return this.inscripcionesService.listarPorActividad(actividadId);
  }

  @Delete(':id')
  @Roles('ALUMNO', 'ADMIN')
  eliminar(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.inscripcionesService.eliminar(id, req.user);
  }
}