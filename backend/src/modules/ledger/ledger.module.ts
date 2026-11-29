import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { LedgerService } from './ledger.service';
import { LedgerResolver } from './ledger.resolver';

@Module({
  imports: [AuthModule],
  providers: [LedgerService, LedgerResolver],
  exports: [LedgerService],
})
export class LedgerModule {}
