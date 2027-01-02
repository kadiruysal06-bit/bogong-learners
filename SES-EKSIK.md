# Kaydı olmayan sesler

Son kontrol: 3 Ocak 2027 (song-cards dalı). Cihaz sesi artık hiç kullanılmıyor: kaydı olmayan cümle sessiz geçer, oyun takılmaz.
Aşağıdaki 14 cümle oyunda kullanılıyor ama henüz kaydı yok. Hepsi `tools/voice-lines-yeni.json` listesinde hazır.
Laptopta `Konusma-Uret.cmd` ile üretilir, çıkan dosya `python3 tools/embed-lines.py <dosya>` ile oyuna girer.

| Anahtar | Cümle | Nerede duyulur |
|---|---|---|
| `mus_s1` | Tiny Steps! | Şarkılar: kartın ilk dokunuşu |
| `mus_s2` | Flying Moth! | Şarkılar |
| `mus_s3` | Hot Cross Buns! | Şarkılar |
| `mus_s4` | Mary Had a Little Lamb! | Şarkılar |
| `mus_s5` | Twinkle, Twinkle! | Şarkılar |
| `mus_s6` | The ABC Song! | Şarkılar |
| `mus_s7` | Row Your Boat! | Şarkılar |
| `mus_s8` | London Bridge! | Şarkılar |
| `mus_s9` | Old MacDonald! | Şarkılar |
| `mus_s10` | Jingle Bells! | Şarkılar |
| `mus_s11` | Ode to Joy! | Şarkılar |
| `mus_s12` | Rainbow Run! | Şarkılar |
| `word_apple` | apple | Learn Letters, Letter Hunt, Write ABC (A harfi) |
| `say_npopcatch` | Pop and Catch! | Ana sayfadaki Pop & Catch düğmesi |

Nasıl bulundu: oyunun kodundaki bütün ses anahtarları (menü adları, harf kelimeleri, müzik ve matematik cümleleri, okuma kelimeleri, harf sesleri, heceler) gömülü seslerle karşılaştırıldı.
Bilerek dışarıda kalanlar: `word_a` (kitaplardaki "a", `snd_a` kaydını kullanıyor) ve `fx_applause` (eski alkış sesi `applause` çalıyor).
