<?php
/**
 * Idempotent WP-CLI seed importer.
 * Usage: wp eval-file /tmp/import-seed.php --allow-root
 * Reads JSON files from wp-content/content-seed/ and creates/updates posts by slug.
 */

$seed_dir = WP_CONTENT_DIR . '/content-seed';
$map = [
    'products.json'   => 'ts_product',
    'industries.json' => 'ts_industry',
    'cases.json'      => 'ts_case',
    'news.json'       => 'ts_news',
];

$string_meta = [
    'subtitle', 'locale', 'category', 'material', 'summary', 'image', 'source_url',
    'excerpt', 'date', 'sector', 'eyebrow', 'hero', 'shortTitle', 'headline', 'intro', 'sort_order', 'content_json',
];
$array_meta = [
    'features', 'applications', 'gallery', 'body', 'paragraphs',
    'certifications', 'checklist',
];

if (!term_exists('en', 'ts_locale')) {
    wp_insert_term('en', 'ts_locale', ['slug' => 'en']);
}
foreach (['architectural', 'marine', 'automotive'] as $cat) {
    if (!term_exists($cat, 'ts_product_category')) {
        wp_insert_term(ucfirst($cat), 'ts_product_category', ['slug' => $cat]);
    }
}

$total = 0;
foreach ($map as $file => $post_type) {
    $path = "$seed_dir/$file";
    if (!file_exists($path)) {
        WP_CLI::warning("Missing $path");
        continue;
    }
    $items = json_decode((string) file_get_contents($path), true);
    if (!is_array($items)) {
        WP_CLI::warning("Invalid JSON in $path");
        continue;
    }
    foreach ($items as $item) {
        $slug = sanitize_title($item['slug']);
        $existing = get_page_by_path($slug, OBJECT, $post_type);
        $post_id = wp_insert_post([
            'ID' => $existing ? $existing->ID : 0,
            'post_type' => $post_type,
            'post_status' => 'publish',
            'post_name' => $slug,
            'post_title' => sanitize_text_field($item['title'] ?? $slug),
            'post_content' => wp_slash($item['intro'] ?? ($item['summary'] ?? '')),
            'post_excerpt' => sanitize_textarea_field($item['excerpt'] ?? ($item['summary'] ?? '')),
        ], true);
        if (is_wp_error($post_id)) {
            WP_CLI::warning("Failed $post_type/$slug: " . $post_id->get_error_message());
            continue;
        }
        foreach ($string_meta as $key) {
            if (isset($item[$key]) && is_scalar($item[$key])) {
                update_post_meta($post_id, $key, (string) $item[$key]);
            }
        }
        foreach ($array_meta as $key) {
            if (isset($item[$key]) && is_array($item[$key])) {
                update_post_meta($post_id, $key, wp_json_encode(array_values($item[$key])));
            }
        }
        if (isset($item['faq']) && is_array($item['faq'])) {
            update_post_meta($post_id, 'faq_json', wp_json_encode(array_values($item['faq'])));
        }
        update_post_meta($post_id, 'locale', 'en');
        wp_set_object_terms($post_id, ['en'], 'ts_locale');
        if ($post_type === 'ts_product' && !empty($item['category'])) {
            wp_set_object_terms($post_id, [$item['category']], 'ts_product_category');
        }
        $total++;
    }
}

$pages_path = "$seed_dir/pages.json";
if (file_exists($pages_path)) {
    $pages = json_decode((string) file_get_contents($pages_path), true);
    foreach (is_array($pages) ? $pages : [] as $slug => $data) {
        $existing = get_page_by_path($slug, OBJECT, 'ts_page');
        $post_id = wp_insert_post([
            'ID' => $existing ? $existing->ID : 0,
            'post_type' => 'ts_page',
            'post_status' => 'publish',
            'post_name' => $slug,
            'post_title' => sanitize_text_field($data['title'] ?? $slug),
            'post_content' => wp_slash($data['intro'] ?? ''),
        ], true);
        if (is_wp_error($post_id)) {
            WP_CLI::warning("Failed ts_page/$slug: " . $post_id->get_error_message());
            continue;
        }
        update_post_meta($post_id, 'locale', 'en');
        update_post_meta($post_id, 'content_json', wp_json_encode($data));
        wp_set_object_terms($post_id, ['en'], 'ts_locale');
        $total++;
    }
}

WP_CLI::success("Imported $total content records.");
