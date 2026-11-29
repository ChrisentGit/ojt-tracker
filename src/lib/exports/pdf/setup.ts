import { Font } from "@react-pdf/renderer";

// react-pdf hyphenates long words by default ("sys-tem"), which looks wrong in a formal report
// and in narrow DTR cells. Returning the whole word turns hyphenation off.
Font.registerHyphenationCallback((word) => [word]);
