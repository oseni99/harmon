declare module "qrcode" {
  export type QRCodeToBufferOptions = {
    type?: string;
    margin?: number;
    scale?: number;
    [key: string]: unknown;
  };

  const QRCode: {
    toBuffer(text: string, options?: QRCodeToBufferOptions): Promise<Buffer>;
  };

  export default QRCode;
}

