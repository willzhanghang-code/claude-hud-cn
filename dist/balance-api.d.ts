export interface BalanceData {
    totalGranted: number;
    totalUsed: number;
    remaining: number;
    percent: number;
}
export declare function getBalance(): Promise<BalanceData | null>;
//# sourceMappingURL=balance-api.d.ts.map