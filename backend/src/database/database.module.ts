import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { readEnvironment } from '../config/environment.js';
import { buildDataSourceOptions } from './data-source-options.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        ...buildDataSourceOptions(readEnvironment(process.env).database),
        autoLoadEntities: true,
      }),
    }),
  ],
})
export class DatabaseModule {}
