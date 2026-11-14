"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { QRCodeSVG } from "qrcode.react";
import { Printer, Copy, Check, ExternalLink, QrCode } from "lucide-react";
import Link from "next/link";

interface AssetQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  asset: any | null;
}

export function AssetQrModal({ isOpen, onClose, asset }: AssetQrModalProps) {
  const [copied, setCopied] = useState(false);

  if (!asset) return null;

  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const assetUrl = `${origin}/assets/${asset.assetTag}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(assetUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Asset QR Code &amp; Physical Tag"
      description="Scan with a mobile camera or barcode reader to instantly open this hardware asset's live record."
      className="max-w-md"
    >
      <div className="space-y-6 pt-2">
        {/* Printable Physical Hardware Label Container */}
        <div
          id="printable-asset-label"
          className="p-5 bg-white text-slate-900 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl flex flex-col items-center text-center space-y-4 shadow-sm"
        >
          {/* Company Watermark */}
          <div className="flex items-center justify-between w-full border-b border-slate-200 pb-2 text-[10px] uppercase tracking-widest text-slate-500 font-bold">
            <span>Corporate IT Property</span>
            <span>Asset Tracking Tag</span>
          </div>

          {/* QR Code Graphic */}
          <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-xs">
            <QRCodeSVG
              value={assetUrl}
              size={180}
              level="H"
              includeMargin={true}
            />
          </div>

          {/* Tag & Serial Number Labels */}
          <div className="space-y-1 w-full">
            <div className="font-mono text-lg font-black tracking-tight text-blue-700">
              {asset.assetTag}
            </div>
            <div className="text-xs font-semibold text-slate-800 line-clamp-1">
              {asset.model}
            </div>
            <div className="font-mono text-[11px] text-slate-500">
              S/N: {asset.serialNumber}
            </div>
          </div>

          <div className="text-[10px] text-slate-400 border-t border-slate-100 pt-2 w-full">
            Scan to inspect lifecycle, maintenance &amp; custody
          </div>
        </div>

        {/* Live URL & Copy Bar */}
        <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between gap-2 text-xs">
          <span className="font-mono truncate text-slate-600 dark:text-slate-300 select-all">
            {assetUrl}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors shrink-0 flex items-center gap-1 font-medium"
            title="Copy URL"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-[11px] text-emerald-600">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span className="text-[11px]">Copy</span>
              </>
            )}
          </button>
        </div>

        {/* Modal Buttons */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Link
            href={`/assets/${asset.assetTag}`}
            className="px-3 py-2 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 inline-flex items-center gap-1.5 hover:underline"
          >
            <span>Open Detail Page</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm flex items-center gap-1.5 transition-colors"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Label</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
