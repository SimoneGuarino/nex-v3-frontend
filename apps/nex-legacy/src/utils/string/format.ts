/**
 * formatta un testo passato rispettando stili di formattazione diversi in base al
 * tipo passato.
 * @param type
 * @param text
 */
export function formatText(type: string, text: string) {
    switch (type.toLowerCase()) {
        case 'sql':
            return formatSqlText(text);

        default:
            return text;
    }
}

function formatSqlText(text: string): string {
    if (!text?.trim()) {
        return '';
    }

    const keywords = [
        'LEFT OUTER JOIN',
        'RIGHT OUTER JOIN',
        'FULL OUTER JOIN',
        'INNER JOIN',
        'LEFT JOIN',
        'RIGHT JOIN',
        'FULL JOIN',
        'CROSS JOIN',
        'GROUP BY',
        'ORDER BY',
        'UNION ALL',
        'SELECT',
        'FROM',
        'WHERE',
        'HAVING',
        'JOIN',
        'ON',
        'AND',
        'OR',
        'LIMIT',
        'OFFSET',
        'INSERT INTO',
        'DELETE FROM',
        'UPDATE',
        'SET',
        'VALUES'
    ];

    const keywordRegex = new RegExp(
        `\\b(${keywords.map(escapeRegExp).join('|')})\\b`,
        'gi'
    );

    return text
        .replace(/\s+/g, ' ')
        .trim()
        .replace(keywordRegex, '\n$1\t')
        .replace(/^\n/, '')
        .replace(/\n\s+/g, '\n')
        .replace(/\t\s+/g, '\t')
        .replace(/\bSELECT\t(.+?)(?=\nFROM\b)/is, (_, fields) => {
            return `SELECT\n\t${fields.replace(/,\s*/g, ',\n\t')}`;
        })
        .trim();
}

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
