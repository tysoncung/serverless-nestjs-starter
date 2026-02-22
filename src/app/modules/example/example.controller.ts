import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CreateExampleDto, UpdateExampleDto } from './dto/create-example.dto';
import { ExampleService } from './example.service';

@ApiTags('Examples')
@Controller('examples')
export class ExampleController {
  constructor(private readonly exampleService: ExampleService) {}

  @Get()
  @ApiOperation({ summary: 'List all examples' })
  @ApiOkResponse({ description: 'List of examples' })
  findAll() {
    return this.exampleService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an example by id' })
  @ApiOkResponse({ description: 'The example' })
  findOne(@Param('id') id: string) {
    return this.exampleService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create an example' })
  @ApiCreatedResponse({ description: 'The created example' })
  create(@Body() dto: CreateExampleDto) {
    return this.exampleService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an example' })
  @ApiOkResponse({ description: 'The updated example' })
  update(@Param('id') id: string, @Body() dto: UpdateExampleDto) {
    return this.exampleService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an example' })
  @ApiNoContentResponse({ description: 'Example deleted' })
  remove(@Param('id') id: string) {
    this.exampleService.remove(id);
  }
}
