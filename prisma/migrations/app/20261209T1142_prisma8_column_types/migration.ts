#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/409385109dd08d7b635d0e2a1171d8f595364e5a927c41e3585a6a108ed14022/contract';
import startContract from '../../snapshots/409385109dd08d7b635d0e2a1171d8f595364e5a927c41e3585a6a108ed14022/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/652c63816d3e057af3f33c754a3b75454b30b1d5d0936886dd5f6895d35359ba/contract';
import endContract from '../../snapshots/652c63816d3e057af3f33c754a3b75454b30b1d5d0936886dd5f6895d35359ba/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropDefault({ schema: 'public', table: 'account', column: 'createdAt' }),
      this.dropDefault({ schema: 'public', table: 'movie_suggestions', column: 'createdAt' }),
      this.dropIndex({ schema: 'public', table: 'rate_limit', index: 'rate_limit_key_key' }),
      this.dropDefault({ schema: 'public', table: 'session', column: 'createdAt' }),
      this.dropIndex({ schema: 'public', table: 'session', index: 'session_token_key' }),
      this.dropDefault({ schema: 'public', table: 'user', column: 'createdAt' }),
      this.dropIndex({ schema: 'public', table: 'user', index: 'user_email_key' }),
      this.dropDefault({ schema: 'public', table: 'verification', column: 'createdAt' }),
      this.alterColumnType({
        schema: 'public',
        table: 'account',
        column: 'accessTokenExpiresAt',
        type: 'timestamptz(3)',
        using: sql`"accessTokenExpiresAt" AT TIME ZONE 'UTC'`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'account',
        column: 'createdAt',
        type: 'timestamptz(3)',
        using: sql`"createdAt" AT TIME ZONE 'UTC'`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'account',
        column: 'refreshTokenExpiresAt',
        type: 'timestamptz(3)',
        using: sql`"refreshTokenExpiresAt" AT TIME ZONE 'UTC'`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'account',
        column: 'updatedAt',
        type: 'timestamptz(3)',
        using: sql`"updatedAt" AT TIME ZONE 'UTC'`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'movie_suggestions',
        column: 'createdAt',
        type: 'timestamptz(3)',
        using: sql`"createdAt" AT TIME ZONE 'UTC'`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'passkey',
        column: 'createdAt',
        type: 'timestamptz(3)',
        using: sql`"createdAt" AT TIME ZONE 'UTC'`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'session',
        column: 'createdAt',
        type: 'timestamptz(3)',
        using: sql`"createdAt" AT TIME ZONE 'UTC'`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'session',
        column: 'expiresAt',
        type: 'timestamptz(3)',
        using: sql`"expiresAt" AT TIME ZONE 'UTC'`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'session',
        column: 'updatedAt',
        type: 'timestamptz(3)',
        using: sql`"updatedAt" AT TIME ZONE 'UTC'`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'user',
        column: 'banExpires',
        type: 'timestamptz(3)',
        using: sql`"banExpires" AT TIME ZONE 'UTC'`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'user',
        column: 'createdAt',
        type: 'timestamptz(3)',
        using: sql`"createdAt" AT TIME ZONE 'UTC'`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'user',
        column: 'updatedAt',
        type: 'timestamptz(3)',
        using: sql`"updatedAt" AT TIME ZONE 'UTC'`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'verification',
        column: 'createdAt',
        type: 'timestamptz(3)',
        using: sql`"createdAt" AT TIME ZONE 'UTC'`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'verification',
        column: 'expiresAt',
        type: 'timestamptz(3)',
        using: sql`"expiresAt" AT TIME ZONE 'UTC'`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'verification',
        column: 'updatedAt',
        type: 'timestamptz(3)',
        using: sql`"updatedAt" AT TIME ZONE 'UTC'`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'rate_limit',
        constraint: 'rate_limit_key_key',
        columns: ['key'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'session',
        constraint: 'session_token_key',
        columns: ['token'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'user',
        constraint: 'user_email_key',
        columns: ['email'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
