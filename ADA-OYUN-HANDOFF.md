# Ada's Play Garden: devir notu

Son güncelleme: 3 Ocak 2027. Bu dosya, işi başka bir Claude hesabından sürdürmek için yazıldı.
**Yeni sohbete ilk mesaj:** "bogong-learners deposundaki ADA-OYUN-HANDOFF.md dosyasını oku, oradan devam edelim."

> Bu depo herkese açık. Buraya anahtar, şifre, kişisel bilgi yazılmaz.

## 1. Kısaca
- 4-6 yaş için İngilizce öğrenme oyunu. Eski adı Little Learners, yeni adı **Ada's Play Garden** (kısayol adı: Ada's Garden).
- Canlı: https://bogong-learners.vercel.app. Vercel projesi `bogong-learners`; `main` dalına giden her şey kendiliğinden yayına çıkar.
- Oyunun tamamı tek dosya: `index.html` (15,72 MB; test sınırı 16 MB). Ses ve resimler içinde gömülü.
- Denendiği cihazlar: iPad ve Lenovo Android tablet.
- **Durum:** 3 Ocak 2027 sürümü yayında: şarkı kartları, yeni Count, kamera motoru `camera/` içinde, dört düzeltme. `art` ve `main` aynı.
- `ball-run` dalında yeni oyun **Roll & Grow** hazır (bölüm 11), inceleme ve yayın onayı bekliyor; 6 sesi kaydedilmedi.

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
| Count | 1-20: her sayının hayvan arkadaşı; 1-100: gizli resim | `count/` |
| Number Garden | matematik oyunları | `maths/` |
| Story Garden | okuma: Sound Hunt, Sound Train, Read It, Word Builder, Clap It, Tricky Words, Little Books | `index.html`, `READING.md` |
| Music Garden | nota öğrenme, dinle bul, 12 resimli şarkı kartı, davul, serbest piyano | `music/` |
| Art Garden | Blank Page, Pictures, Write ABC (harf yazma), Magic Mirror (3D) | `write/`, `mirror/`, `index.html` |
| Feelings | How I Feel; Feelings Match (ses sorar, üç karakterden biri seçilir) | `index.html` |
| Balloon Trip | Ada bahçeden Ay'a uçar, 6 durak, 6 görev, karga balon çalar | `balloons/` |
| Bird Catch | sepet doldurma, hediye, 26 arkadaşlık albüm; karga, arı, kelebek, altın kuş | `birds/` |
| Roll & Grow (Pop & Catch içinde) | top koşusu: aynı sayıya çarp, top bir büyüsün; 5 bölüm (3, 4, 5, 7, 10) | `roll/` (ball-run dalı) |

Menü düğmeleri adını sesle söyler. Balon ve kuş oyunları kamerayla ya da dokunarak oynanır.
Kayıtlar cihazda (localStorage): `ll_write_v1`, `ll_birds_v1`, `ll_balloons_v1`, `ll_music_v1`, `ll_intro_song`, `ll_count_v1`, `ll_paint_music` ve diğerleri. **Bu adlar değişirse çocuğun ilerlemesi silinir.**

## 4. Dosyalar nasıl değiştirilir
- Klasörü olan bölümler (`intro maths mirror music birds balloons write count`) **kendi klasöründe** değiştirilir, sonra `python3 tools/build-<ad>.py` çalışır. `index.html` içindeki o parçalar elle değiştirilmez, sonraki derlemede kaybolur.
- Resim değişince sıra: `python3 art/embed.py`, sonra build-maths, mirror, music, intro, birds, balloons, write, count.
- `art/embed.py` içinde `ALIAS`: aynı kütüphane resmini ikinci bir adla, başka boyutta gömer (şimdilik `let_apple` = `n_apple`, 380 px). `embed.py` `apple-touch-icon.png` dosyasını da yeniden yazar; içerik değişmediyse o dosya commit'e girmez.
- Resim kütüphanesi ve GPT promptları: `art/sets.py`, `art/books.py`, `art/maths.py`, `art/music.py`, `art/library/`. Ayrıntı: `art/README.md`.
- Logo ve ad değişikliği: `art/yeni-ad/` (`logo-adali.png` tanıtım için, `logo-adasiz.png` oyunun içinde, `yerlestir.py` yerleştirir).
- Test: `node --test tests/*.mjs` (81 test, hepsi geçmeli). Görünüş için Playwright ile iPad, tablet ve telefon ölçülerinde ekran görüntüsü alınır.

## 5. Yayına alma
Onaydan sonra:
```
git fetch
git rev-list --count art..origin/main     # 0 olmalı
git show origin/main:index.html > index17.html     # sıradaki yedek; her yayında numara bir artar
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
4. ~~El tanıma parçası uygulamanın içine konacak~~ **Yapıldı (3 Ocak 2027):** `camera/` klasörü (17 MB). Android paketine bu klasör de girecek; orada `HAND_FROM` listesindeki internet yedeği silinecek.
5. Siteyi gösteren kabuk değil, oyunu içinde taşıyan ve internetsiz çalışan Android paketi.
6. Kullanım hakları: yapay zekâ şarkı, ses ve resimlerinin ticari şartları. **Eski alkış ve iki "aww" sesinin kaynağı bilinmiyor**, bulunamazsa yenisi üretilir.
7. Kapalı test: kişisel hesapta 12 kişi, 14 gün. Kurallar değişebilir, başlamadan Google'ın sayfasından yeniden bakılmalı.
8. Mağaza başlığı önerisi: `Ada's Play Garden: ABC & Maths` (30 karakter).

**Küçük fikirler (istenmedi, sorulmalı):** Write ABC'ye rakamlar; Victoria okullarındaki eğik yazı seçeneği; eski `index1-16.html` yedeklerini yayından çıkarmak.

## 10. 3 Ocak 2027 sürümü (yayında)
**Şarkı kartları (Music Garden > Songs):**
- Her kartta renkli çubuklar yerine büyük bir resim var; şarkı adı küçük yazıyla duruyor, kart rengi ve üç yıldız aynı.
- Resimler: s1 `sng_steps`, s2 `pic_moth`, s3 `pic_bun`, s4 `sng_lamb`, s5 `sng_twinkle`, s6 `ic_letters`, s7 `sng_boat`, s8 `sng_bridge`, s9 `let_cow`, s10 `pic_bell`, s11 `feel_happy`, s12 `sng_rainbow` (`MU_SONG_PIC`, `music/music-pure.js`). Altı yeni `sng_` resmi `art/library/54-sarkilar/` içinde; `embed.py`'de `sng` 260 px ve nesneye kırpılıyor. Resmi olmayan kart kendiliğinden renkli çubuklara döner.
- İlk dokunuş: kart seçilir (halka, hafif kalkma), öğretmen şarkının adını söyler, piyano ilk satırı çalar (3,2-5 sn; `muPreview`), yeşil oynat düğmesi çıkar. Aynı karta ya da düğmeye ikinci dokunuş şarkıyı açar. Başka karta dokunmak öncekini hemen susturur.
- Geri, ekrandan çıkmak, sayfayı gizlemek ve sessiz düğmesi sesi keser. Sessizdeyken kart yine seçilir. Kaydırma kart seçmez.
- Şarkı kimlikleri (`s1`-`s12`), sırası ve `ll_music_v1` değişmedi; yıldızlar korunuyor.

**Dört düzeltme:**
1. "Practice voice (temporary)" düğmesi kalktı, cihaz sesi tamamen kapandı (`speak()` boş, hece kodunda da yok). Kaydı olmayan cümle sessiz geçer, oyun beklemez. Eksik kayıtlar: `SES-EKSIK.md`.
2. A harfi artık **apple** (`let_apple`, `n_apple` resminin 380 px kopyası). Clap It'te aeroplane kendi üç alkışlık kelimesi olarak kaldı ve resmi `let_aeroplane` ile geliyor. Kuş albümünde daha önce kazanılmış aeroplane kartı apple kartı olarak kalır.
3. Letter Hunt'ta resmin altındaki kelime soru açıkken görünmez, doğru cevaptan sonra belirir; yerleşim kaymaz.
4. Ana sayfa düğmesi "Pop & Catch" oldu, sayfa adıyla aynı.

**Sesler:** 14 yeni kayıt (`mus_s1`-`mus_s12`, `word_apple`, `say_npopcatch`) laptopta `Adas-Play-Garden-Konusma-2` ile üretildi ve oyuna eklendi. Eksik ses yok.

**Son kontrolde eklenenler:** dik ekranda şarkı resimleri büyütüldü; Letter Hunt'ta doğru cevaptan sonraki bekleme 2,2 sn oldu (her beşincide 3 sn), çünkü alkışlayan Ada kelimenin üstünü örtüyordu.

**Yenilenen Count (Numbers > Count), `count/`:**
- 1-20: kartta sayı ve hayvanın gölgesi durur. Karta girince her dokunuşta bir hayvan zıplayıp gelir, öğretmen sayar. Bitince hayvanlar dans eder, kart renklenir ve yıldız alır. Beşerli sıralar, ondan sonra boşluk (13 = on ve üç). Dokunulmazsa el işareti yol gösterir.
- 1-100: sayıların altında gizli resim var (12 kitap resmi sırayla). Sıradaki sayı parlar, ama her sayı açılabilir. Yarım kalan resim kayıtlı kalır.
- Kayıt `ll_count_v1`. Yeni ses ya da resim eklenmedi.

**Kamera motoru (`camera/`):** MediaPipe el tanıma artık sitenin kendi klasöründen yükleniyor, başka siteye istek gitmiyor. Klasöre ulaşılamazsa (tek dosyalık deneme) ya da cihaz çok eskiyse aynı sürüm internetten alınır, o da olmazsa hareket algılama çalışır. `camera` klasörü `.vercelignore` dosyasına **yazılmaz**. Denerken üstüne çizgi çizilmiş el fotoğrafı kullanma, model bulamaz.

**Değişen test:** okuma testlerindeki "kelimeler cihaz sesine düşebilir" testi artık "hiçbir şey cihaz sesine düşmez" diye bakıyor. Yeni testler: `tests/songcards.test.mjs` (7 test).

## 11. ball-run dalı: Roll & Grow (3 Ocak 2027, inceleme bekliyor)
- Ada'nın istediği top koşusu oyununun kendi hâli. Başka bir oyunun adı, resmi, simgesi ya da düzeni yok; yalnız "koşarken aynı topu topla, büyüt" fikri.
- Yeri: Pop & Catch sayfasında, iki oyunun altında geniş düğme. Geri düğmesi Pop & Catch'e döner. Ana sayfa taşmasın diye oraya konmadı; istenirse ana sayfaya alınabilir.
- Oynanış: top yolda kendi kendine yuvarlanır, parmakla sağa sola kaydırılır (klavyede oklar). Aynı sayılı topa çarpınca birleşir, bir büyür, rengi değişir, öğretmen sayıyı söyler (`number_N`, zaten kayıtlı). Başka sayı kenara itilir, ceza yok. Taş bir sayı geri götürür, 1'in altına inmez. Kaçırılan sayı sonraki sıralarda yine gelir; bölüm kaybedilmez.
- Sayı ve renk: 1 turuncu, 2 yeşil, 3 mavi, 4 mor, 5 pembe, 6 sarı, 7 kırmızı, 8 turkuaz, 9 kahverengi, 10 altın (gökkuşağı halkalı). Topun üstünde sayı ve on çerçevesi gibi noktalar (üstte beş, altta kalanı).
- Bölümler: hedef 3, 4, 5, 7, 10. İlk iki bölümde gereken top parlayan halkayla gösterilir, ilk bölümde taş yok. Taş hiçbir zaman gereken topun hemen önüne konmaz. Beşinci bölümden sonra tur başa döner, biraz hızlanır. Kayıt: `ll_roll_v1` (`{lv, round}`).
- Bitiş: çiçekli gökkuşağı kemeri, konfeti, büyük top ve Ada'nın sevinen resmi, yeşil oynat düğmesi sonraki bölümü açar.
- Her şey kodla çiziliyor (canvas), yeni resim ya da kütüphane yok; dosyaya yaklaşık 27 KB ekledi.
- Dosyalar: `roll/roll-pure.js` (kurallar), `roll/roll.js` (ekran), `roll/roll.html`, `roll/roll.css`; derleme `python3 tools/build-roll.py`; test `tests/roll.test.mjs` (13 test, sahte sayfada oyunu baştan sona oynatır).
- Kayıt bekleyen 6 cümle: `say_nrollgrow`, `say_roll`, `say_rollto`, `say_rollsame`, `say_rolloops`, `say_rollwin` (`tools/voice-lines-yeni.json` sonunda, `SES-EKSIK.md`'de). Kaydedilene kadar sessiz geçer.
- Cihazda bakılacak: parmakla kaydırma hızı, topların büyüklüğü telefonda, bölümlerin hızı 5 yaş için.
