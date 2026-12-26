// Only adjacent, standalone list markers at the beginning of a line are duplicates.
export function singleListMarker(text: string) {
    return text.replace(
        /^([\t \u00a0]*[-–—•▪●][\t \u00a0]+)(?:[-–—•▪●][\t \u00a0]+)+/gmu,
        "$1"
    );
}
