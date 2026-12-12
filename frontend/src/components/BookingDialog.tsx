import type { Event } from "../types/event";

export interface BookingDialogProps {
  event: Event;
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (ticketCount: number) => void;
}

export default function BookingDialog(
  props: BookingDialogProps
) {
  void props;

  return null;
}
