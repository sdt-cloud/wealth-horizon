# Interactive Wealth Horizon (Yatırım Simülatörü) // v1.0

Ultra-premium, fütüristik "Cyberpunk-Fintech" estetiğine sahip interaktif bir finansal gelecek simülatörü. 

Kullanıcıların birikim hedeflerini, bileşik faiz gücünü ve günlük küçük tasarrufların ("Ne Olurdu?" senaryoları) uzun vadedeki devasa etkilerini dinamik ve göz alıcı bir grafik üzerinde görselleştirmesini sağlar.

---

## 🎨 Tasarım Estetiği (Design Aesthetics)

- **Cyberpunk-Fintech Paleti:** Derin uzay laciverti (`#070b19`), parlayan neon yeşili (`#00ff66`), elektrikli camgöbeği (`#00f0ff`) ve siber pembe (`#ff007f`) renk geçişleri.
- **Glassmorphism (Cam Tasarımı):** Yüksek kaliteli buzlu cam görünümlü arka planlar, ince neon kenarlıklar ve radial ışımalar.
- **Dinamik Grafik (Interactive SVG):** Herhangi bir harici kütüphane kullanmadan, saf matematiksel koordinat hesaplamalarıyla çizilen, üzerine gelindiğinde fütüristik bir lazer çizgisiyle veriyi takip eden özelleştirilmiş SVG grafiği.
- **Mikro Etkileşimler:** Tıklanan kartlarda ve kaydırıcı çubuklarda neon titreşimleri, yumuşak büyüme animasyonları.

---

## 🧮 Matematiksel Model (Mathematical Model)

Bileşik faiz hesaplamaları aylık birikim formülüne dayanır. Faiz yıllık olarak belirtilir ancak aylık olarak işletilir (compound interest with monthly contributions):

$$A = P \times (1 + r/n)^{n \times t} + PMT \times \frac{(1 + r/n)^{n \times t} - 1}{r/n} \times (1 + r/n)$$

Burada:
- $A$: Vade sonundaki toplam servet (Net Worth)
- $P$: Başlangıç sermayesi (Initial Capital)
- $PMT$: Aylık birikim tutarı (Monthly Savings)
- $r$: Yıllık getiri oranı (Annual Interest Rate, ondalık formatta)
- $n$: Yıldaki bileşik faiz dönemi sayısı ($12$, aylık)
- $t$: Vade süresi (Years)

"Ne Olurdu?" senaryoları aktif edildiğinde, seçilen senaryoların tasarruf miktarları $PMT$ değerine eklenir ve grafik üzerindeki fırlama etkisi anlık olarak hesaplanıp çizilir.

---

## 🚀 Çalıştırma

Proje sıfır bağımlılıklı (zero-dependency) ve tamamen çevrimdışı çalışmaya uyumludur. Geliştirme sunucusunu başlatmak için:

```bash
python3 -m http.server 3000
```

Ardından tarayıcıdan `http://localhost:3000` adresine gitmeniz yeterlidir.
