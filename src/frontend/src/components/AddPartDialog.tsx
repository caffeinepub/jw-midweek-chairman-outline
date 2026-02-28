import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useAddPart } from "../hooks/useQueries";

const SECTIONS = [
  "Treasures from God's Word",
  "Apply Yourself to the Field Ministry",
  "Living as Christians",
];

interface AddPartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meetingId: bigint;
  existingPartsCount: number;
}

export default function AddPartDialog({
  open,
  onOpenChange,
  meetingId,
  existingPartsCount,
}: AddPartDialogProps) {
  const addPart = useAddPart();

  const [partTitle, setPartTitle] = useState("");
  const [section, setSection] = useState("Treasures from God's Word");
  const [duration, setDuration] = useState("5");
  const [publisher, setPublisher] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const durationNum = Number.parseInt(duration, 10);
    if (!partTitle.trim()) {
      toast.error("Part title is required");
      return;
    }
    if (Number.isNaN(durationNum) || durationNum < 1) {
      toast.error("Duration must be at least 1 minute");
      return;
    }

    addPart.mutate(
      {
        meetingId,
        section,
        partTitle: partTitle.trim(),
        durationMinutes: BigInt(durationNum),
        publisher: publisher.trim(),
        sortOrder: BigInt(existingPartsCount + 1),
      },
      {
        onSuccess: () => {
          toast.success("Part added");
          setPartTitle("");
          setPublisher("");
          setDuration("5");
          onOpenChange(false);
        },
        onError: () => toast.error("Failed to add part"),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">Add Meeting Part</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="space-y-2">
            <Label htmlFor="ap-section">Section</Label>
            <Select value={section} onValueChange={setSection}>
              <SelectTrigger id="ap-section">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SECTIONS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ap-title">Part Title</Label>
            <Input
              id="ap-title"
              value={partTitle}
              onChange={(e) => setPartTitle(e.target.value)}
              placeholder="e.g. Treasures Talk, Bible Reading…"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="ap-duration">Duration (minutes)</Label>
              <Input
                id="ap-duration"
                type="number"
                min={1}
                max={90}
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ap-publisher">Publisher (optional)</Label>
              <Input
                id="ap-publisher"
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                placeholder="Name"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={addPart.isPending}>
              {addPart.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                  Adding…
                </>
              ) : (
                "Add Part"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
