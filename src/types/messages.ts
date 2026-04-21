export interface MessageQuery {
  address: string;
  limit?: number;
}

export interface MailMessage {
  id?: string;
  seen?: boolean;
  [key: string]: unknown;
}

export interface UpdateMessageInput extends MessageQuery {
  seen?: boolean;
}

export interface MarkReadInput {
  address?: string;
}

export interface MessageListData {
  messages?: MailMessage[];
  total?: number;
  unreadCount?: number;
}

export interface MessageSource {
  source?: string;
  [key: string]: unknown;
}
