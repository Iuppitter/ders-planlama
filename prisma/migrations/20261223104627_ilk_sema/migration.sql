-- CHECK kısıtları elle eklendi. Prisma, SQLite tablosunu değiştiren bir migration üretirken
-- tabloyu yeniden kurar ve bu kısıtları yazmaz; yeni migration dosyasına yeniden ekleyin.

-- CreateTable
CREATE TABLE "Ogrenci" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "takmaAd" TEXT NOT NULL,
    "hedef" TEXT NOT NULL,
    "seviye" INTEGER NOT NULL,
    CONSTRAINT "Ogrenci_hedef_uzunluk_check" CHECK (length(trim("hedef")) BETWEEN 1 AND 300),
    CONSTRAINT "Ogrenci_seviye_aralik_check" CHECK ("seviye" BETWEEN 1 AND 8)
);

-- CreateTable
CREATE TABLE "Danisman" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "takmaAd" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Ders" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kod" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "akts" INTEGER NOT NULL,
    CONSTRAINT "Ders_akts_pozitif_check" CHECK ("akts" > 0)
);

-- CreateTable
CREATE TABLE "OnKosul" (
    "dersId" INTEGER NOT NULL,
    "onKosulDersId" INTEGER NOT NULL,

    PRIMARY KEY ("dersId", "onKosulDersId"),
    CONSTRAINT "OnKosul_dersId_fkey" FOREIGN KEY ("dersId") REFERENCES "Ders" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "OnKosul_onKosulDersId_fkey" FOREIGN KEY ("onKosulDersId") REFERENCES "Ders" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "OnKosul_kendisi_degil_check" CHECK ("dersId" <> "onKosulDersId")
);

-- CreateTable
CREATE TABLE "Donem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "yil" INTEGER NOT NULL,
    "ad" TEXT NOT NULL,
    "maxAkts" INTEGER NOT NULL,
    CONSTRAINT "Donem_ad_gecerli_check" CHECK ("ad" IN ('GUZ', 'BAHAR')),
    CONSTRAINT "Donem_maxAkts_pozitif_check" CHECK ("maxAkts" > 0)
);

-- CreateTable
CREATE TABLE "DersKaydi" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ogrenciId" INTEGER NOT NULL,
    "dersId" INTEGER NOT NULL,
    "donemId" INTEGER NOT NULL,
    "durum" TEXT NOT NULL,
    CONSTRAINT "DersKaydi_ogrenciId_fkey" FOREIGN KEY ("ogrenciId") REFERENCES "Ogrenci" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DersKaydi_dersId_fkey" FOREIGN KEY ("dersId") REFERENCES "Ders" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "DersKaydi_donemId_fkey" FOREIGN KEY ("donemId") REFERENCES "Donem" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "DersKaydi_durum_gecerli_check" CHECK ("durum" IN ('DEVAM', 'GECTI', 'KALDI'))
);

-- CreateTable
CREATE TABLE "DonemPlani" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ogrenciId" INTEGER NOT NULL,
    "donemId" INTEGER NOT NULL,
    "durum" TEXT NOT NULL DEFAULT 'TASLAK',
    "olusturulma" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "guncellenme" DATETIME NOT NULL,
    CONSTRAINT "DonemPlani_ogrenciId_fkey" FOREIGN KEY ("ogrenciId") REFERENCES "Ogrenci" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DonemPlani_donemId_fkey" FOREIGN KEY ("donemId") REFERENCES "Donem" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "DonemPlani_durum_gecerli_check" CHECK ("durum" IN ('TASLAK', 'INCELEMEDE', 'DUZELTME_ISTENDI', 'ONAYLANDI'))
);

-- CreateTable
CREATE TABLE "DonemPlaniDetay" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "planId" INTEGER NOT NULL,
    "dersId" INTEGER NOT NULL,
    CONSTRAINT "DonemPlaniDetay_planId_fkey" FOREIGN KEY ("planId") REFERENCES "DonemPlani" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DonemPlaniDetay_dersId_fkey" FOREIGN KEY ("dersId") REFERENCES "Ders" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DanismanDegerlendirmesi" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "planId" INTEGER NOT NULL,
    "danismanId" INTEGER NOT NULL,
    "karar" TEXT NOT NULL,
    "yorum" TEXT,
    "tarih" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DanismanDegerlendirmesi_planId_fkey" FOREIGN KEY ("planId") REFERENCES "DonemPlani" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "DanismanDegerlendirmesi_danismanId_fkey" FOREIGN KEY ("danismanId") REFERENCES "Danisman" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "DanismanDegerlendirmesi_karar_gecerli_check" CHECK ("karar" IN ('ONAYLANDI', 'DUZELTME_ISTENDI')),
    CONSTRAINT "DanismanDegerlendirmesi_yorum_uzunluk_check" CHECK ("yorum" IS NULL OR length(trim("yorum")) BETWEEN 1 AND 500),
    CONSTRAINT "DanismanDegerlendirmesi_duzeltme_yorumlu_check" CHECK ("karar" <> 'DUZELTME_ISTENDI' OR "yorum" IS NOT NULL)
);

-- CreateTable
CREATE TABLE "AiOneri" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "planId" INTEGER NOT NULL,
    "ozet" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "istemSurumu" TEXT NOT NULL,
    "tarih" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AiOneri_planId_fkey" FOREIGN KEY ("planId") REFERENCES "DonemPlani" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AiOneriUyari" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "oneriId" INTEGER NOT NULL,
    "metin" TEXT NOT NULL,
    CONSTRAINT "AiOneriUyari_oneriId_fkey" FOREIGN KEY ("oneriId") REFERENCES "AiOneri" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AiOneriDersi" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "oneriId" INTEGER NOT NULL,
    "onerilenKod" TEXT NOT NULL,
    "dersId" INTEGER,
    "gerekce" TEXT NOT NULL,
    "hedefDayanagi" BOOLEAN NOT NULL,
    "tamamlananDerslerDayanagi" BOOLEAN NOT NULL,
    "planKisitlariDayanagi" BOOLEAN NOT NULL,
    "karar" TEXT NOT NULL DEFAULT 'BEKLIYOR',
    "kararTarihi" DATETIME,
    "secilenDersId" INTEGER,
    CONSTRAINT "AiOneriDersi_oneriId_fkey" FOREIGN KEY ("oneriId") REFERENCES "AiOneri" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AiOneriDersi_dersId_fkey" FOREIGN KEY ("dersId") REFERENCES "Ders" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "AiOneriDersi_secilenDersId_fkey" FOREIGN KEY ("secilenDersId") REFERENCES "Ders" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "AiOneriDersi_karar_gecerli_check" CHECK ("karar" IN ('BEKLIYOR', 'KABUL', 'DUZENLENDI', 'RED')),
    CONSTRAINT "AiOneriDersi_karar_tarihi_check" CHECK (("karar" = 'BEKLIYOR') = ("kararTarihi" IS NULL)),
    CONSTRAINT "AiOneriDersi_kabul_dersi_check" CHECK ("karar" <> 'KABUL' OR "dersId" IS NOT NULL),
    CONSTRAINT "AiOneriDersi_secilen_ders_check" CHECK (("karar" = 'DUZENLENDI') = ("secilenDersId" IS NOT NULL)),
    CONSTRAINT "AiOneriDersi_dayanak_var_check" CHECK ("hedefDayanagi" OR "tamamlananDerslerDayanagi" OR "planKisitlariDayanagi")
);

-- CreateTable
CREATE TABLE "AiOneriIhlali" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "oneriDersiId" INTEGER NOT NULL,
    "kuralNo" TEXT NOT NULL,
    "mesaj" TEXT NOT NULL,
    CONSTRAINT "AiOneriIhlali_oneriDersiId_fkey" FOREIGN KEY ("oneriDersiId") REFERENCES "AiOneriDersi" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AiOneriIhlali_kuralNo_gecerli_check" CHECK ("kuralNo" IN ('K-01', 'K-02', 'K-03', 'K-04'))
);

-- CreateIndex
CREATE UNIQUE INDEX "Ogrenci_takmaAd_key" ON "Ogrenci"("takmaAd");

-- CreateIndex
CREATE UNIQUE INDEX "Danisman_takmaAd_key" ON "Danisman"("takmaAd");

-- CreateIndex
CREATE UNIQUE INDEX "Ders_kod_key" ON "Ders"("kod");

-- CreateIndex
CREATE INDEX "OnKosul_onKosulDersId_idx" ON "OnKosul"("onKosulDersId");

-- CreateIndex
CREATE UNIQUE INDEX "Donem_yil_ad_key" ON "Donem"("yil", "ad");

-- CreateIndex
CREATE INDEX "DersKaydi_dersId_idx" ON "DersKaydi"("dersId");

-- CreateIndex
CREATE INDEX "DersKaydi_donemId_idx" ON "DersKaydi"("donemId");

-- CreateIndex
CREATE UNIQUE INDEX "DersKaydi_ogrenciId_dersId_donemId_key" ON "DersKaydi"("ogrenciId", "dersId", "donemId");

-- CreateIndex
CREATE INDEX "DonemPlani_donemId_idx" ON "DonemPlani"("donemId");

-- CreateIndex
CREATE UNIQUE INDEX "DonemPlani_ogrenciId_donemId_key" ON "DonemPlani"("ogrenciId", "donemId");

-- CreateIndex
CREATE INDEX "DonemPlaniDetay_dersId_idx" ON "DonemPlaniDetay"("dersId");

-- CreateIndex
CREATE UNIQUE INDEX "DonemPlaniDetay_planId_dersId_key" ON "DonemPlaniDetay"("planId", "dersId");

-- CreateIndex
CREATE INDEX "DanismanDegerlendirmesi_planId_idx" ON "DanismanDegerlendirmesi"("planId");

-- CreateIndex
CREATE INDEX "DanismanDegerlendirmesi_danismanId_idx" ON "DanismanDegerlendirmesi"("danismanId");

-- CreateIndex
CREATE INDEX "AiOneri_planId_idx" ON "AiOneri"("planId");

-- CreateIndex
CREATE INDEX "AiOneriUyari_oneriId_idx" ON "AiOneriUyari"("oneriId");

-- CreateIndex
CREATE INDEX "AiOneriDersi_oneriId_idx" ON "AiOneriDersi"("oneriId");

-- CreateIndex
CREATE INDEX "AiOneriDersi_dersId_idx" ON "AiOneriDersi"("dersId");

-- CreateIndex
CREATE INDEX "AiOneriDersi_secilenDersId_idx" ON "AiOneriDersi"("secilenDersId");

-- CreateIndex
CREATE INDEX "AiOneriIhlali_oneriDersiId_idx" ON "AiOneriIhlali"("oneriDersiId");
