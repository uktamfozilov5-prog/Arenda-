import { Module } from '@nestjs/common';
import { AppController } from './service.js';
import { Database } from './store.js';

@Module({ controllers: [AppController], providers: [Database] })
export class AppModule {}
