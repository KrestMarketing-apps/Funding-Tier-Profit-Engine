import { p } from "../lib/paths";

export const metadata = {
  title: "Funding Tier Profit Engine",
  description: "Funding Tier Profit Engine",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      {/* Written by hand rather than via the metadata API: the app is served
          under a sub-path, and these hrefs need the prefix applied explicitly. */}
      <head>
        <link rel="icon" href={p("/favicon.ico")} sizes="any" />
        <link rel="icon" type="image/png" sizes="32x32" href={p("/favicon-32x32.png")} />
        <link rel="apple-touch-icon" sizes="180x180" href={p("/apple-touch-icon.png")} />
        <meta name="theme-color" content="#0f9b8e" />
        {/* Every adjustable number field always shows its up/down arrows, not only on hover. */}
        <style dangerouslySetInnerHTML={{ __html: `input[type="number"]{-moz-appearance:number-input!important;appearance:auto!important}input:focus,select:focus,textarea:focus{outline:none;border-color:#0f9d8a!important;box-shadow:0 0 0 3px rgba(15,157,138,.18)}body{background:#eef3f7}input[type="number"]::-webkit-inner-spin-button,input[type="number"]::-webkit-outer-spin-button{-webkit-appearance:inner-spin-button!important;opacity:1!important;cursor:pointer;margin-left:4px}` }} />
      </head>
            <body style={{ margin: 0, padding: 0 }}>
        {children}
        <script src="https://ai.fundingtier.com/toolkit.js" defer />
      </body>
    </html>
  );
}
