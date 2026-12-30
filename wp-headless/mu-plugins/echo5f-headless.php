<?php
/**
 * Plugin Name: Echo 5F Headless Content Schema
 * Description: Registers multilingual content types and WPGraphQL fields for the Tianshang / Paerfei export site. Disables the public WordPress front end.
 * Version: 1.0.0
 * Author: ECHO 5F TRADING · DIGITAL GROWTH
 */

if (!defined('ABSPATH')) {
    exit;
}

const E5F_POST_TYPES = [
    'ts_product'   => ['TsProduct',   'TsProducts',   'Products'],
    'ts_industry'  => ['TsIndustry',  'TsIndustries', 'Industries'],
    'ts_case'      => ['TsCase',      'TsCases',      'Projects'],
    'ts_news'      => ['TsNewsItem',  'TsNewsItems',  'News'],
    'ts_page'      => ['TsPage',      'TsPages',      'Pages'],
];

const E5F_ARRAY_META = [
    'features', 'applications', 'gallery', 'body', 'paragraphs',
    'certifications', 'checklist',
];

const E5F_STRING_META = [
    'subtitle', 'locale', 'category', 'material', 'summary', 'image', 'source_url',
    'excerpt', 'date', 'sector', 'eyebrow', 'hero', 'shortTitle', 'headline', 'intro', 'sort_order', 'content_json', 'faq_json',
];

add_action('init', function (): void {
    foreach (E5F_POST_TYPES as $slug => [$single, $plural, $menu]) {
        register_post_type($slug, [
            'labels' => ['name' => $menu, 'singular_name' => $single],
            'public' => false,
            'show_ui' => true,
            'show_in_menu' => true,
            'show_in_rest' => true,
            'supports' => ['title', 'editor', 'excerpt', 'thumbnail', 'custom-fields'],
            'menu_icon' => 'dashicons-portfolio',
            'show_in_graphql' => true,
            'graphql_single_name' => $single,
            'graphql_plural_name' => $plural,
        ]);
    }

    register_taxonomy('ts_locale', array_keys(E5F_POST_TYPES), [
        'labels' => ['name' => 'Locales', 'singular_name' => 'Locale'],
        'public' => false,
        'show_ui' => true,
        'show_in_rest' => true,
        'hierarchical' => false,
        'show_in_graphql' => true,
        'graphql_single_name' => 'TsLocale',
        'graphql_plural_name' => 'TsLocales',
    ]);

    register_taxonomy('ts_product_category', ['ts_product'], [
        'labels' => ['name' => 'Product Categories', 'singular_name' => 'Product Category'],
        'public' => false,
        'show_ui' => true,
        'show_in_rest' => true,
        'hierarchical' => false,
        'show_in_graphql' => true,
        'graphql_single_name' => 'TsProductCategory',
        'graphql_plural_name' => 'TsProductCategories',
    ]);

    foreach (array_merge(E5F_STRING_META, E5F_ARRAY_META) as $key) {
        foreach (array_keys(E5F_POST_TYPES) as $type) {
            register_post_meta($type, $key, [
                'type' => 'string',
                'single' => true,
                'show_in_rest' => true,
                'auth_callback' => fn () => current_user_can('edit_posts'),
            ]);
        }
    }
});

add_action('graphql_register_types', function (): void {
    if (!function_exists('register_graphql_field')) {
        return;
    }

    foreach (array_keys(E5F_POST_TYPES) as $type) {
        foreach (E5F_STRING_META as $key) {
            register_graphql_field($type, $key, [
                'type' => 'String',
                'resolve' => fn ($post) => (string) get_post_meta($post->databaseId, $key, true),
            ]);
        }
        foreach (E5F_ARRAY_META as $key) {
            register_graphql_field($type, $key, [
                'type' => ['list_of' => 'String'],
                'resolve' => function ($post) use ($key) {
                    $raw = get_post_meta($post->databaseId, $key, true);
                    if (is_array($raw)) {
                        return array_map('strval', $raw);
                    }
                    $decoded = json_decode((string) $raw, true);
                    return is_array($decoded) ? array_map('strval', $decoded) : [];
                },
            ]);
        }
    }

    register_graphql_object_type('Echo5FSiteSettings', [
        'fields' => [
            'shortName'          => ['type' => 'String'],
            'exporter'           => ['type' => 'String'],
            'manufacturer'       => ['type' => 'String'],
            'tagline'            => ['type' => 'String'],
            'description'        => ['type' => 'String'],
            'founded'            => ['type' => 'String'],
            'certificationsJson' => ['type' => 'String'],
            'contactStatus'      => ['type' => 'String'],
            'exportEmail'        => ['type' => 'String'],
            'whatsapp'           => ['type' => 'String'],
            'phone'              => ['type' => 'String'],
            'contactPerson'      => ['type' => 'String'],
            'officeAddress'      => ['type' => 'String'],
            'factoryLocation'    => ['type' => 'String'],
            'responseSla'        => ['type' => 'String'],
        ],
    ]);

    register_graphql_field('RootQuery', 'siteSettings', [
        'type' => 'Echo5FSiteSettings',
        'resolve' => function () {
            $file = WP_CONTENT_DIR . '/content-seed/site.json';
            $data = file_exists($file) ? json_decode((string) file_get_contents($file), true) : [];
            $brand = $data['brand'] ?? [];
            $contact = $data['contact'] ?? [];
            $certs = $brand['certifications'] ?? [];
            return [
                'shortName'          => $brand['shortName'] ?? '',
                'exporter'           => $brand['exporter'] ?? '',
                'manufacturer'       => $brand['manufacturer'] ?? '',
                'tagline'            => $brand['tagline'] ?? '',
                'description'        => $brand['description'] ?? '',
                'founded'            => isset($brand['founded']) ? (string) $brand['founded'] : '',
                'certificationsJson' => wp_json_encode($certs),
                'contactStatus'      => $contact['status'] ?? '',
                'exportEmail'        => $contact['exportEmail'] ?? '',
                'whatsapp'           => $contact['whatsapp'] ?? '',
                'phone'              => $contact['phone'] ?? '',
                'contactPerson'      => $contact['contactPerson'] ?? '',
                'officeAddress'      => $contact['officeAddress'] ?? '',
                'factoryLocation'    => $contact['factoryLocation'] ?? '',
                'responseSla'        => $contact['responseSla'] ?? '',
            ];
        },
    ]);
});

// Headless mode: block public front-end rendering while keeping admin and REST/GraphQL reachable.
add_action('template_redirect', function (): void {
    if (is_admin() || defined('REST_REQUEST') || defined('GRAPHQL_REQUEST')) {
        return;
    }
    status_header(404);
    wp_die('Headless WordPress: content is served through the Astro front end.', 'Not Found', ['response' => 404]);
});

add_filter('xmlrpc_enabled', '__return_false');
add_action('wp_before_admin_bar_render', function (): void {
    global $wp_admin_bar;
    $wp_admin_bar->remove_menu('site-name');
});

// Allow the static Astro front end to query GraphQL from a different origin.
add_action('init', function (): void {
    if (function_exists('graphql_init')) {
        add_filter('graphql_response_headers_to_send', function (array $headers): array {
            $headers['Access-Control-Allow-Origin'] = '*';
            $headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
            return $headers;
        });
    }
});
