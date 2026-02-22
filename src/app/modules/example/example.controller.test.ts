import { Test } from '@nestjs/testing';
import { describe, it, expect, beforeEach } from 'vitest';

import { ExampleController } from './example.controller';
import { ExampleService } from './example.service';

describe('ExampleController', () => {
  let controller: ExampleController;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [ExampleController],
      providers: [ExampleService],
    }).compile();

    controller = module.get(ExampleController);
  });

  it('should create and list items', () => {
    const item = controller.create({ name: 'Test Item', description: 'A test' });
    expect(item).toHaveProperty('id');
    expect(item.name).toBe('Test Item');

    const all = controller.findAll();
    expect(all).toHaveLength(1);
  });

  it('should update an item', () => {
    const item = controller.create({ name: 'Original' });
    const updated = controller.update(item.id, { name: 'Updated' });
    expect(updated.name).toBe('Updated');
  });

  it('should delete an item', () => {
    const item = controller.create({ name: 'To Delete' });
    controller.remove(item.id);
    expect(controller.findAll()).toHaveLength(0);
  });
});
