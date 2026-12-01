import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import MosaicSite from "@/components/ui/mosaic-site"
import { siteProps } from "@/brand"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MosaicSite {...siteProps} />
  </StrictMode>,
)
