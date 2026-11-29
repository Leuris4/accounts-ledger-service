import type { DataSourceOptions } from 'typeorm';

import { User } from '../modules/users/entities/user.entity';
import { Account } from '../modules/accounts/entities/account.entity';
import { Transaction } from '../modules/ledger/entities/transaction.entity';

export function createDatabaseOptions(
  getEnv: (key: string) => string,
): DataSourceOptions {
  return {
    type: 'postgres',
    host: getEnv('DB_HOST'),
    port: Number(getEnv('DB_PORT')),
    username: getEnv('DB_USERNAME'),
    password: getEnv('DB_PASSWORD'),
    database: getEnv('DB_DATABASE'),

    entities: [User, Account, Transaction],
    migrations: [__dirname + '/migrations/*{.ts,.js}'],

    migrationsTableName: 'migrations',
    synchronize: false,
    logging: false,
  };
}
