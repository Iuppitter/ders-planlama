import "dotenv/config";
import { istemciOlustur } from "../src/lib/veritabani";
import { ornekVeriYukle } from "./ornek-veri";

async function calistir() {
  const istemci = istemciOlustur();
  try {
    const yuklendi = await ornekVeriYukle(istemci);
    console.log(
      yuklendi
        ? "Örnek veriler yüklendi."
        : "Veri tabanında kayıt var, örnek veri yüklenmedi. Baştan başlamak için: npm run db:sifirla",
    );
  } finally {
    await istemci.$disconnect();
  }
}

calistir().catch((hata) => {
  console.error(hata);
  process.exitCode = 1;
});
