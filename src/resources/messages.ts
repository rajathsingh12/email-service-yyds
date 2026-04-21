import type { Transport } from "../core/transport";
import type {
  MailMessage,
  MarkReadInput,
  MessageListData,
  MessageQuery,
  MessageSource,
  UpdateMessageInput,
} from "../types/messages";

export class MessagesResource {
  constructor(private readonly transport: Transport) {}

  list(query: MessageQuery): Promise<MailMessage[]> {
    return this.transport
      .request<MessageListData>({
        method: "GET",
        path: "/messages",
        query: { ...query },
      })
      .then((data) => data.messages ?? []);
  }

  get(id: string, query: MessageQuery): Promise<MailMessage> {
    return this.transport.request({
      method: "GET",
      path: `/messages/${id}`,
      query: { ...query },
    });
  }

  update(id: string, input: UpdateMessageInput): Promise<MailMessage> {
    const { address, ...body } = input;
    return this.transport.request({
      method: "PATCH",
      path: `/messages/${id}`,
      query: { address },
      body,
    });
  }

  delete(id: string, query: MessageQuery): Promise<void> {
    return this.transport.request({
      method: "DELETE",
      path: `/messages/${id}`,
      query: { ...query },
    });
  }

  markRead(input: MarkReadInput = {}): Promise<Record<string, unknown>> {
    return this.transport.request({
      method: "POST",
      path: "/messages/mark-read",
      query: { ...input },
    });
  }

  source(id: string, query: MessageQuery): Promise<MessageSource> {
    return this.transport
      .request<{ id?: string; data?: string }>({
        method: "GET",
        path: `/sources/${id}`,
        query: { ...query },
      })
      .then((data) => ({ id: data.id, source: data.data }));
  }
}
