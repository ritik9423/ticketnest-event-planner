package com.ticketnest.api.util;

import java.util.Locale;
import java.util.regex.Pattern;

public final class SlugUtil {

    private static final Pattern NON_SLUG = Pattern.compile("[^a-z0-9]+");
    private static final Pattern EDGE_DASH = Pattern.compile("^-+|-+$");

    private SlugUtil() {}

    public static String slugify(String raw) {
        if (raw == null || raw.isBlank()) {
            return "event";
        }
        String lower = raw.trim().toLowerCase(Locale.ROOT);
        String dashed = NON_SLUG.matcher(lower).replaceAll("-");
        String trimmed = EDGE_DASH.matcher(dashed).replaceAll("");
        return trimmed.isEmpty() ? "event" : trimmed;
    }
}
