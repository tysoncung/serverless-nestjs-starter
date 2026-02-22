import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { CreateExampleDto, UpdateExampleDto } from './dto/create-example.dto';

export interface Example {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class ExampleService {
  private readonly items: Example[] = [];

  findAll(): Example[] {
    return this.items;
  }

  findOne(id: string): Example {
    const item = this.items.find((i) => i.id === id);
    if (!item) {
      throw new NotFoundException(`Example with id "${id}" not found`);
    }
    return item;
  }

  create(dto: CreateExampleDto): Example {
    const now = new Date().toISOString();
    const item: Example = {
      id: randomUUID(),
      name: dto.name,
      description: dto.description,
      createdAt: now,
      updatedAt: now,
    };
    this.items.push(item);
    return item;
  }

  update(id: string, dto: UpdateExampleDto): Example {
    const item = this.findOne(id);
    if (dto.name !== undefined) item.name = dto.name;
    if (dto.description !== undefined) item.description = dto.description;
    item.updatedAt = new Date().toISOString();
    return item;
  }

  remove(id: string): void {
    const index = this.items.findIndex((i) => i.id === id);
    if (index === -1) {
      throw new NotFoundException(`Example with id "${id}" not found`);
    }
    this.items.splice(index, 1);
  }
}
