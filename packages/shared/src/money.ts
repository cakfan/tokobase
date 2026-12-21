// Uang selalu integer rupiah. Jangan pernah memakai float untuk menghitung harga.

export function assertRupiah(value: number): number {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`Nilai rupiah harus integer >= 0, diterima: ${value}`);
  }
  return value;
}

const idr = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

/** Hanya untuk tampilan. Hasilnya tidak boleh dipakai untuk perhitungan. */
export function formatRupiah(value: number): string {
  return idr.format(assertRupiah(value));
}
