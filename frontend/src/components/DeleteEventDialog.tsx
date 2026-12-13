import type { Event } from "../types/event";

export interface DeleteEventDialogProps {
  event: Event;
  isSubmitting: boolean;
  confirmationDisabled: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

export default function DeleteEventDialog(
  props: DeleteEventDialogProps
) {
  void props;

  return null;
}
