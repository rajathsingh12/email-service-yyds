export interface MessageQuery {
  address: string;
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
  [key: string]: unknown;
}

export interface MessageSource {
  source?: string;
  [key: string]: unknown;
}
