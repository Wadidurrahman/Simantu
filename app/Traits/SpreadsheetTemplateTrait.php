<?php

namespace App\Traits;

use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

trait SpreadsheetTemplateTrait
{
    protected function streamXlsxTemplate(
        string $filename,
        string $mainSheetTitle,
        array $headers,
        array $sampleRow,
        array $timNames = [],
        array $notes = []
    ): StreamedResponse {
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle($mainSheetTitle);

        foreach ($headers as $colIdx => $header) {
            $colLetter = Coordinate::stringFromColumnIndex($colIdx + 1);
            $cell = $sheet->getCell("{$colLetter}1");
            $cell->setValue($header);
            $cell->getStyle()->getFont()->setBold(true)->getColor()->setRGB('FFFFFF');
            $cell->getStyle()->getFill()
                ->setFillType(Fill::FILL_SOLID)
                ->getStartColor()->setRGB('1D4ED8');
        }

        foreach ($sampleRow as $colIdx => $val) {
            $colLetter = Coordinate::stringFromColumnIndex($colIdx + 1);
            $cell = $sheet->getCell("{$colLetter}2");
            $cell->setValueExplicit((string) $val, DataType::TYPE_STRING);
        }

        foreach (range(1, count($headers)) as $colIndex) {
            $colLetter = Coordinate::stringFromColumnIndex($colIndex);
            $sheet->getColumnDimension($colLetter)->setAutoSize(true);
        }

        if (! empty($timNames) || ! empty($notes)) {
            $refSheet = $spreadsheet->createSheet();
            $refSheet->setTitle('Referensi_Pengisian');

            $rowCursor = 1;
            if (! empty($timNames)) {
                $refSheet->setCellValue("A{$rowCursor}", 'DAFTAR NAMA TIM KERJA VALID (COPY-PASTE KE KOLOM tim_kerja)');
                $refSheet->getStyle("A{$rowCursor}")->getFont()->setBold(true);
                $rowCursor++;

                foreach ($timNames as $namaTim) {
                    $refSheet->setCellValueExplicit("A{$rowCursor}", (string) $namaTim, DataType::TYPE_STRING);
                    $rowCursor++;
                }
                $rowCursor++;
            }

            if (! empty($notes)) {
                $refSheet->setCellValue("A{$rowCursor}", 'ATURAN PENGISIAN:');
                $refSheet->getStyle("A{$rowCursor}")->getFont()->setBold(true);
                $rowCursor++;

                foreach ($notes as $note) {
                    $refSheet->setCellValue("A{$rowCursor}", "- {$note}");
                    $rowCursor++;
                }
            }

            $refSheet->getColumnDimension('A')->setAutoSize(true);
        }

        $spreadsheet->setActiveSheetIndex(0);

        return response()->streamDownload(function () use ($spreadsheet) {
            $writer = new Xlsx($spreadsheet);
            $writer->save('php://output');
        }, $filename, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    protected function parseSpreadsheetRows($file): array
    {
        $ext = strtolower($file->getClientOriginalExtension());
        if (in_array($ext, ['xlsx', 'xls'], true)) {
            $spreadsheet = IOFactory::load($file->getRealPath());
            return $spreadsheet->getSheet(0)->toArray(null, true, true, false);
        }

        $content = preg_replace('/^\xEF\xBB\xBF/', '', file_get_contents($file->getRealPath()));
        $lines = preg_split('/\r\n|\r|\n/', trim($content));
        $delimiter = substr_count($lines[0] ?? '', ';') >= substr_count($lines[0] ?? '', ',') ? ';' : ',';

        return array_map(fn ($line) => str_getcsv($line, $delimiter), $lines);
    }

    protected function normalisasiTeks(string $teks): string
    {
        return mb_strtolower(trim(preg_replace('/\s+/', ' ', $teks)));
    }

    protected function parseAngkaRupiah(mixed $value): float
    {
        if (is_int($value) || is_float($value)) {
            return (float) $value;
        }

        $str = trim((string) $value);
        $str = preg_replace('/[^\d.,]/', '', $str);

        if ($str === '') {
            return 0.0;
        }

        if (str_contains($str, '.') && str_contains($str, ',')) {
            $str = str_replace('.', '', $str);
            $str = str_replace(',', '.', $str);
        } elseif (str_contains($str, ',')) {
            $parts = explode(',', $str);
            $str = (count($parts) === 2 && strlen($parts[1]) <= 2)
                ? str_replace(',', '.', $str)
                : str_replace(',', '', $str);
        } elseif (preg_match('/^\d{1,3}(\.\d{3})+$/', $str)) {
            $str = str_replace('.', '', $str);
        }

        return (float) $str;
    }
}
