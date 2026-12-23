# Risk kaydı

Olasılık ve etki değerleri ilk tahmindir; ekip toplantılarında güncellenir. En öncelikli iki risk R-01 ve R-02'dir.

| No | Risk | Olasılık | Etki | Önlem | Gerçekleşirse | Sorumlu rol |
| --- | --- | --- | --- | --- | --- | --- |
| R-01 | API anahtarı açık repoya veya istemci koduna girer | Orta | Yüksek | Anahtar yalnızca sunucudaki `.env` dosyasında; `.gitignore` ve PR'da anahtar taraması | Anahtar hemen iptal edilir ve yenilenir; commit'i silmek yeterli sayılmaz | Lider |
| R-02 | AI, katalogda olmayan veya kurala aykırı ders önerir | Yüksek | Yüksek | Her öneri kural motorundan geçer; geçmeyen öneri plana eklenemez | Uyarı gösterilir, vaka AI değerlendirme setine eklenir | Test/Kalite |
| R-03 | Gerçek öğrenci verisi kullanılır | Düşük | Yüksek | Yalnızca sentetik veri ve takma ad | Veri silinir, commit geçmişi temizlenir | Test/Kalite |
| R-04 | AI servisi kapanır veya kota biter | Orta | Yüksek | Zaman aşımı, hata mesajı, elle planlama; demodan önce kota kontrolü | Demo kayıtlı öneriyle sürer ve bu söylenir | Lider |
| R-05 | AI ücreti beklenmedik biçimde artar | Düşük | Orta | Ücretsiz katman, günlük çağrı sınırı, 5 dolar üst sınır | AI çağrısı kapatılır | Lider |
| R-06 | Öneri veya danışman onayı resmî karar sanılır | Orta | Orta | Tavsiye etiketi, gerekçe ve "resmî değildir" notu | Ekran metni düzeltilir | Dokümantasyon/Sunum |
| R-07 | Bir üyenin kod katkısı GitHub'da görünmez | Orta | Yüksek | Herkes kendi hesabından commit atar; katkı toplantılarda kontrol edilir | Kalan işlerden kod görevi aktarılır | Lider |
| R-08 | Şema gecikir ve ona bağlı işler bekler | Orta | Yüksek | ER diyagramı gereksinimler biter bitmez yapılır; ekranlar örnek veriyle başlar | Danışman yorumu sona bırakılır, onay ve düzeltme isteme korunur | Lider |
| R-09 | Öğrenci numarası veya kişisel bilgi açık repoda görünür | Orta | Yüksek | Ders belgeleri ve raporlar repoya konmaz; commit'te GitHub'ın gizli e-posta adresi kullanılır | Repo geçici olarak özele alınır, bilgi geçmişten temizlenir | Lider |
| R-10 | Kapsam büyür | Orta | Orta | MVP dışı istekler sonraya bırakılır | Kapsam ekip toplantısında yeniden kesilir | Analist |
| R-11 | Rol dağılımı onaylanmaz veya değişir | Düşük | Orta | Onay erken istenir | Rol işleri aktarılır, kod işleri aynı kişide kalır | Lider |
| R-12 | Kullanılan AI modeli kapatılır | Düşük | Orta | Model adı ortam değişkeninde durur | Ad değiştirilir, AI vakaları yeniden çalıştırılır | Lider |
