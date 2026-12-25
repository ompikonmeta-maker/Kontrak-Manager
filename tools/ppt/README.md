# PPT pengenalan SKM
Data contoh (karangan) → rekam layar → deck → animasi bawaan PowerPoint.
1. `node rekam-kasus.js <kerja>/k [id,...]` (kasus `upload` butuh env `XL` = file .xlsx contoh) dan `node menu.js <kerja>/m [id,...]`
2. `PPTX_SKILL=<folder skill pptx> node deck.js <kerja> dasar.pptx` (butuh `pptxgenjs`, `sharp`)
3. `python3 gerak.py dasar.pptx dasar.pptx.json Mengenal-SKM.pptx`
Isi slide: `isi.js`; langkah simulasi: `kasus.js`; layar menu: `menu.js`; data contoh: `seed-ppt.js`.
