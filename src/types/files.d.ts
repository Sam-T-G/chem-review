// File types the bundler handles that TypeScript does not know about.
declare module '*.css'
declare module '*.woff2' {
  const asset: number
  export default asset
}
declare module '*.webp' {
  /** The bundler gives an image as its address, or as its address with its size. */
  const asset: string | { uri: string; width: number; height: number }
  export default asset
}
