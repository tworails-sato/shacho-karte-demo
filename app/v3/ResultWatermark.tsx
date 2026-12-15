import Image from "next/image";

export default function ResultWatermark(){
  return <footer className="v3-watermark">
    <Image src="/images/shacho-karte-logo.png" width={52} height={29} alt="社長カルテ" unoptimized/>
    <a href="https://karte.ceo-sherpa.com/">karte.ceo-sherpa.com</a>
  </footer>;
}
