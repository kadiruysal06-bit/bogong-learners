# Ada's Play Garden: devir notu

Son güncelleme: 2 Ocak 2027. Bu dosya, işi başka bir Claude hesabından sürdürmek için yazıldı.
**Yeni sohbete ilk mesaj:** "bogong-learners deposundaki ADA-OYUN-HANDOFF.md dosyasını oku, oradan devam edelim."

> Bu depo herkese açık. Buraya anahtar, şifre, kişisel bilgi yazılmaz.

## 1. Kısaca
- 4-6 yaş için İngilizce öğrenme oyunu. Eski adı Little Learners, yeni adı **Ada's Play Garden** (kısayol adı: Ada's Garden).
- Canlı: https://bogong-learners.vercel.app. Vercel projesi `bogong-learners`; `main` dalına giden her şey kendiliğinden yayına çıkar.
- Oyunun tamamı tek dosya: `index.html` (15,4 MB; test sınırı 16 MB). Ses ve resimler içinde gömülü.
- Denendiği cihazlar: iPad ve Lenovo Android tablet.
- **Durum:** son istenen her şey yapıldı ve 31 Aralık 2026'da yayınlandı. `art` ve `main` aynı. Yarım iş yok.

## 2. Çalışma kuralları
1. **Yayından önce mutlaka sorulur.** Her onay yalnız o yayın içindir. Onay gelmeden `main` dalına oyun değişikliği gitmez.
2. Cevaplar Türkçe, kısa, telefonda okunur. Oyunun dili İngilizce (Avustralya).
3. Deneme için tek dosyalık HTML gönderilir.
4. Koyu zemin yok. Açık, neşeli, okunaklı renkler.
5. Çocuk okuyamaz: soru sesle sorulur, seçenek resimdir. Yazıya dayalı yeni oyun yapılmaz.
6. Ses anahtarı (Gemini) sohbete, depoya ya da gönderilen dosyaya asla yazılmaz. Yalnız laptoptaki `.env` dosyasında durur.
7. Cihaz sesi istenmiyor, cümleler öğretmen sesiyle kaydedilir. Kaydı olmayan cümle sessiz geçilir.
8. Başka uygulamaların ses ve resimleri oyuna konmaz.

## 3. Oyunda neler var
| Bölüm | İçerik | Kaynak |
|---|---|---|
| Açılış | iki resim (dik, yatay), her açılışta değişen 5 şarkı; 1 ve 2 favori, iki kat sık | `intro/` |
| Letters, Numbers | öğrenme, Letter Hunt, Number Hunt | `index.html` |
| Number Garden | matematik oyunları | `maths/` |
| Story Garden | okuma: Sound Hunt, Sound Train, Read It, Word Builder, Clap It, Tricky Words, Little Books | `index.html`, `READING.md` |
| Music Garden | nota öğrenme, dinle bul, 12 şarkı, davul, serbest piyano | `music/` |
| Art Garden | Blank Page, Pictures, Write ABC (harf yazma), Magic Mirror (3D) | `write/`, `mirror/`, `index.html` |
| Feelings | How I Feel; Feelings Match (ses sorar, üç karakterden biri seçilir) | `index.html` |
| Balloon Trip | Ada bahçeden Ay'a uçar, 6 durak, 6 görev, karga balon çalar | `balloons/` |
| Bird Catch | sepet doldurma, hediye, 26 arkadaşlık albüm; karga, arı, kelebek, altın kuş | `birds/` |

Menü düğmeleri adını sesle söyler. Balon ve kuş oyunları kamerayla ya da dokunarak oynanır.
Kayıtlar cihazda (localStorage): `ll_write_v1`, `ll_birds_v1`, `ll_balloons_v1`, `ll_music_v1`, `ll_intro_song`, `ll_paint_music` ve diğerleri. **Bu adlar değişirse çocuğun ilerlemesi silinir.**

## 4. Dosyalar nasıl değiştirilir
- Klasörü olan bölümler (`intro maths mirror music birds balloons write`) **kendi klasöründe** değiştirilir, sonra `python3 tools/build-<ad>.py` çalışır. `index.html` içindeki o parçalar elle değiştirilmez, sonraki derlemede kaybolur.
- Resim değişince sıra: `python3 art/embed.py`, sonra build-maths, mirror, music, intro, birds, balloons, write.
- Resim kütüphanesi ve GPT promptları: `art/sets.py`, `art/books.py`, `art/maths.py`, `art/music.py`, `art/library/`. Ayrıntı: `art/README.md`.
- Logo ve ad değişikliği: `art/yeni-ad/` (`logo-adali.png` tanıtım için, `logo-adasiz.png` oyunun içinde, `yerlestir.py` yerleştirir).
- Test: `node --test tests/*.mjs` (56 test, hepsi geçmeli). Görünüş için Playwright ile iPad, tablet ve telefon ölçülerinde ekran görüntüsü alınır.

## 5. Yayına alma
Onaydan sonra:
```
git fetch
git rev-list --count art..origin/main     # 0 olmalı
git show origin/main:index.html > index16.html     # sıradaki yedek; her yayında numara bir artar
git add -A && git commit -m "..." && git push origin art
git checkout main && git merge --ff-only art && git push origin main && git checkout art
```
Bir dakika sonra canlı sayfa `index.html` ile karşılaştırılır. Geri dönüş: istenen `indexN.html` içeriği `index.html` yapılır.
İş dalı `art`. Yeni üst klasör ya da not dosyası eklenince `.vercelignore` dosyasına da yazılır.

## 6. Ses ve şarkı üretimi (laptopta çift tıklama)
- Laptopta masaüstündeki `little learners` klasörü kullanılır. Anahtar `Little-Learners-Sesler/.env` içinde; bu klasör silinmez.
- **Konuşma:** `Adas-Play-Garden-Konusma/Konusma-Uret.cmd`. Yeni cümleler `tools/voice-lines-yeni.json` listesine eklenir, laptopta `tools/voice-lines.json` adıyla durur. Hazır olanları atlar. Çıkan `SONUC-konusma.json`, `python3 tools/embed-lines.py <dosya>` ile oyuna girer. Ses `en-au-tutor-3`, model `gemini-3.8-flash-tts`, günlük sınır 100 istek.
- **Şarkı:** `Adas-Play-Garden-Muzik/Muzik-Uret.cmd`, şarkısı yaklaşık 4 sent. Beş şarkıyı yerleştirme: `python3 tools/build-intro.py 1.mp3 2.mp3 3.mp3 4.mp3 5.mp3`.
- "Ada" Türkçedeki gibi kısa iki "a" ile söylenir. Kitaplarda tek başına "a" sesi æ.

## 7. Alınan kararlar
- "Little Learners" adı mağazalarda dolu ve Avustralya'da benzer adlı bir okuma programı var; bu yüzden ad değişti. Kedi **Pip** kaldı, ama uygulama adında ve mağaza yazısında öne çıkarılmaz; Tim adında karakter eklenmez.
- Slogan önerisi: "Come and play. Watch me grow." ("Where little minds bloom" birçok kreşte kullanılıyor.) Henüz seçilmedi.
- Mağazada çocuğun adı, soyadı, fotoğrafı ya da ona dayandığı bilgisi yazılmaz; "kızım için yaptım" demek yeter.
- Para: reklam yok, abonelik yok; birkaç bölüm ücretsiz, tamamı bir kerelik küçük ücret. Bu bir öneri, kesinleşmedi.

## 8. Cihazda bakılacaklar (geri bildirim bekleniyor)
- [ ] Kuş ve balon oyunu gerçek kamerayla nasıl? Burada yalnız dokunarak denendi.
- [ ] Lenovo'da akıcı mı (balon, kuş, Magic Mirror)? Sayfa açılışı uzun mu?
- [ ] Karga ve arı sesleri (kodla üretildi), kelebeğin "Hee hee" gülüşü iyi mi?
- [ ] Write ABC parmağı rahat izliyor mu, çok mu titiz?
- [ ] Balloon Trip'te çocuk hangi durakta sıkılıyor ya da takılıyor?
- [ ] Davul oyunu 5 yaş için zor mu? Açılış şarkısının sesi yüksek mi?

## 9. Sıradaki işler
**Google Play hazırlığı (konuşuldu, başlanmadı, önce onay):**
1. Adı mağazalarda ve IP Australia marka kaydında aramak: "Ada's Play Garden" ve "Pip". Web aramasında aynı adla uygulama çıkmadı, marka kaydına bakılmadı.
2. Gizlilik sayfası: görüntü kaydedilmez ve cihazdan çıkmaz.
3. Oyunlar dokunarak açılsın; kamera küçük bir ebeveyn sorusunun arkasında olsun; gözetim ve çevre uyarısı eklensin.
4. El tanıma parçası (MediaPipe) şu an internetten iniyor; uygulamanın içine konacak.
5. Siteyi gösteren kabuk değil, oyunu içinde taşıyan ve internetsiz çalışan Android paketi.
6. Kullanım hakları: yapay zekâ şarkı, ses ve resimlerinin ticari şartları. **Eski alkış ve iki "aww" sesinin kaynağı bilinmiyor**, bulunamazsa yenisi üretilir.
7. Kapalı test: kişisel hesapta 12 kişi, 14 gün. Kurallar değişebilir, başlamadan Google'ın sayfasından yeniden bakılmalı.
8. Mağaza başlığı önerisi: `Ada's Play Garden: ABC & Maths` (30 karakter).

**Küçük fikirler (istenmedi, sorulmalı):** Write ABC'ye rakamlar; Victoria okullarındaki eğik yazı seçeneği; ana sayfadaki "Balloon Pop" adını içindeki iki oyuna uydurmak; eski `index1-15.html` yedeklerini yayından çıkarmak.
