import { Entity, 
    Check, 
    Unique, 
    Index, 
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    CreateDateColumn
} from "typeorm";

import { Account } from "../../accounts/entities/account.entity";
import { TransactionType } from "../enums/transaction-type.enum";

@Entity('transactions')
@Check('CHK_transaction_amount', `"amount" > 0 AND "amount" <> 'NaN'::numeric`)
@Unique('UQ_transaction_idempotency', [
    'accountId', 
    'idempotencyKey'
])
@Index('IDX_transaction_account_date', [
    'accountId', 
    'createdAt', 
    'id'
])
export class Transaction {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'uuid' })
    accountId!: string;

    @ManyToOne(() => Account, {
        nullable: false,
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'accountId' })
    account!: Account;

    @Column({ 
        type: 'numeric', 
        precision: 18, 
        scale: 2 
    })
    amount!: string;

    @Column({
        type: 'enum',
        enum: TransactionType,
        enumName: 'transaction_type_enum',
    })
    type!: TransactionType;

    @Column({
        type: 'varchar',
        length: 255,
        nullable: true,
    })
    description!: string | null;

    @Column({
        type: 'uuid',
    })
    idempotencyKey!: string;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt!: Date;
}