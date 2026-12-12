import type {
  BookEventInput,
  BookEventResponse,
} from "../types/booking";

export async function bookEvent(
  token: string,
  eventId: string,
  input: BookEventInput
): Promise<BookEventResponse> {
  void token;
  void eventId;
  void input;

  throw new Error("Not implemented");
}
