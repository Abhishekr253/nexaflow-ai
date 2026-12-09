
const fs = require("fs/promises");
const path = require("path");
const { PDFParse } = require("pdf-parse");
const mammoth = require("mammoth");
const ExcelJS = require("exceljs");
const { parse } = require("csv-parse/sync");

// Extract PDF text
const extractPDFText = async (filePath) => {
    const buffer = await fs.readFile(filePath);

    const signature = buffer.subarray(0, 5).toString("ascii");

    if (signature !== "%PDF-") {
        throw new Error("Invalid PDF file");
    }

    const parser = new PDFParse({ data: buffer });

    try {
        const result = await parser.getText();
        const text = result.text?.trim();

        if (!text) {
            throw new Error(
                "No readable text found in this PDF. Scanned PDFs are not supported yet."
            );
        }

        return text;
    } finally {
        await parser.destroy();
    }
};

// Extract Word document text
const extractDOCXText = async (filePath) => {
    const result = await mammoth.extractRawText({
        path: filePath,
    });

    const text = result.value?.trim();

    if (!text) {
        throw new Error("No readable text found in this Word document");
    }

    return text;
};

// Extract Excel workbook content
const extractXLSXText = async (filePath) => {
    const workbook = new ExcelJS.Workbook();

    await workbook.xlsx.readFile(filePath);

    const sections = [];

    workbook.eachSheet((worksheet) => {
        const rows = [];

        worksheet.eachRow((row) => {
            const values = row.values
                .slice(1)
                .map((value) => {
                    if (value === null || value === undefined) {
                        return "";
                    }

                    if (typeof value === "object") {
                        if (value.text) return value.text;

                        if (value.result !== undefined) {
                            return String(value.result);
                        }

                        return JSON.stringify(value);
                    }

                    return String(value);
                });

            if (values.some((value) => value.trim())) {
                rows.push(values.join(" | "));
            }
        });

        if (rows.length) {
            sections.push(
                `Sheet: ${worksheet.name}\n${rows.join("\n")}`
            );
        }
    });

    const text = sections.join("\n\n").trim();

    if (!text) {
        throw new Error("No readable data found in this Excel workbook");
    }

    return text;
};

// Extract CSV text
const extractCSVText = async (filePath) => {
    const fileContent = await fs.readFile(filePath, "utf8");

    const records = parse(fileContent, {
        skip_empty_lines: true,
        relax_column_count: true,
        bom: true,
    });

    const text = records
        .map((row) => row.map((value) => String(value)).join(" | "))
        .join("\n")
        .trim();

    if (!text) {
        throw new Error("No readable data found in this CSV file");
    }

    return text;
};

// Extract plain text
const extractTXTText = async (filePath) => {
    const text = await fs.readFile(filePath, "utf8");

    if (!text.trim()) {
        throw new Error("The text file is empty");
    }

    return text.trim();
};

// Extract text based on file extension
const extractDocumentText = async (filePath, mimeType) => {
    const extension = path.extname(filePath).toLowerCase();

    switch (extension) {
        case ".pdf":
            return extractPDFText(filePath);

        case ".docx":
            return extractDOCXText(filePath);

        case ".xlsx":
            return extractXLSXText(filePath);

        case ".csv":
            return extractCSVText(filePath);

        case ".txt":
            return extractTXTText(filePath);

        default:
            throw new Error("Unsupported document format");
    }
};

// Split extracted text into overlapping chunks
const splitIntoChunks = (text, chunkSize = 1000, overlap = 150) => {
    const cleanedText = text.replace(/\s+/g, " ").trim();

    if (!cleanedText) {
        return [];
    }

    const chunks = [];
    let start = 0;

    while (start < cleanedText.length) {
        const end = Math.min(start + chunkSize, cleanedText.length);

        const chunk = cleanedText.slice(start, end).trim();

        if (chunk) {
            chunks.push(chunk);
        }

        if (end === cleanedText.length) {
            break;
        }

        start = end - overlap;
    }

    return chunks;
};

module.exports = {
    extractPDFText,
    extractDOCXText,
    extractXLSXText,
    extractCSVText,
    extractTXTText,
    extractDocumentText,
    splitIntoChunks,
};
