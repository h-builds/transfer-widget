import type { ITransferRepository } from "./ITransferRepository";
import type { Transfer, TransferStatus } from "../types/transfer";
import axiosClient from "../http/axiosClient";

export class TransferRepository implements ITransferRepository {
  async getStatus(transferId: string): Promise<TransferStatus> {
    const { data: currentStatus } = await axiosClient.get<TransferStatus>(
      `/api/v1/transfers/${transferId}/status`,
    );
    return currentStatus;
  }

  async getTransfer(transferId: string): Promise<Transfer> {
    const { data: transferDetails } = await axiosClient.get<Transfer>(
      `/api/v1/transfers/${transferId}`,
    );
    return transferDetails;
  }

  async retryTransfer(
    transferId: string,
  ): Promise<{ queued: boolean; newAttempt: number }> {
    const { data: retryOutcome } = await axiosClient.post<{
      queued: boolean;
      newAttempt: number;
    }>(`/api/v1/transfers/${transferId}/retry`);
    return retryOutcome;
  }
}
