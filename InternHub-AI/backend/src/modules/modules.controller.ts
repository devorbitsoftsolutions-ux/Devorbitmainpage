import {
  Controller, Get, Post, Put, Delete, Patch,
  Body, Param, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ModulesService } from './modules.service';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('Modules')
@Controller('modules')
export class ModulesController {
  constructor(private readonly modulesService: ModulesService) {}

  @Get('course/:courseId')
  @ApiOperation({ summary: 'Get all modules for a course' })
  async findByCourse(@Param('courseId') courseId: string) {
    return this.modulesService.findByCourse(courseId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get module by ID' })
  async findOne(@Param('id') id: string) {
    return this.modulesService.findOne(id);
  }

  @Post()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN', 'MENTOR')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a module' })
  async create(@Body() body: { title: string; description?: string; courseId: string }) {
    return this.modulesService.create(body);
  }

  @Put(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN', 'MENTOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a module' })
  async update(@Param('id') id: string, @Body() body: any) {
    return this.modulesService.update(id, body);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a module' })
  async remove(@Param('id') id: string) {
    await this.modulesService.remove(id);
  }

  @Patch('reorder')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN', 'MENTOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reorder modules' })
  async reorder(@Body() body: { items: { id: string; order: number }[] }) {
    return this.modulesService.reorder(body.items);
  }

  @Patch(':id/toggle-lock')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN', 'MENTOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle module lock status' })
  async toggleLock(@Param('id') id: string) {
    return this.modulesService.toggleLock(id);
  }

  @Patch(':id/toggle-publish')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN', 'MENTOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle module publish status' })
  async togglePublish(@Param('id') id: string) {
    return this.modulesService.togglePublish(id);
  }
}
