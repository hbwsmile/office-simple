declare module 'mammoth' {
  export function convertToHtml(input: {
    arrayBuffer: ArrayBuffer
  }, options?: { styleMap: string[] }): Promise<{ value: string; messages: Array<{ type: string; message: string }> }>
}
