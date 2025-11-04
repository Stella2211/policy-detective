import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog"
import { Button } from "../ui/button"
import { Upload } from "lucide-react"
import { BulkCardUpload } from "../BulkCardUpload"

interface BulkUploadDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onComplete: () => void
}

export function BulkUploadDialog({
  open,
  onOpenChange,
  onComplete,
}: BulkUploadDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Upload className="h-4 w-4 mr-2" />
          一括アップロード
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>カードを一括アップロード</DialogTitle>
          <DialogDescription>
            ZIPファイルをアップロードして、複数のカードを一度に追加できます。
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <BulkCardUpload onComplete={onComplete} />
        </div>
        <div className="text-sm text-gray-600 bg-blue-50 p-4 rounded-lg">
          <p className="font-medium mb-2">ZIPファイルの構造:</p>
          <pre className="text-xs bg-white p-2 rounded border overflow-x-auto">
            {`cards.zip
├── cards.json (または cards.csv)
└── images/
    ├── card1.jpg
    ├── card2.jpg
    └── ...`}
          </pre>
          <p className="mt-2 text-xs">
            <strong>cards.json:</strong> [{"{"}"title": "...", "description":
            "...", "imagePath": "images/card1.jpg"{"}"}]
            <br />
            <strong>cards.csv:</strong> title,description,imagePath
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
