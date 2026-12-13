import type { Event } from "../types/event";

export interface AddSeatsDialogProps {
  event: Event;
  isSubmitting: boolean;
  confirmationDisabled: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (seatCount: number) => void;
}

export default function AddSeatsDialog(
  props: AddSeatsDialogProps
) {
  void props;

  return null;
}
