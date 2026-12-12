<?php
/**
 * Plugin Name: KeClinic Site
 * Description: Languages (English at /, Arabic at /ar, Russian at /ru, German at /de), hreflang, JSON-LD, redirects from the old Next.js URLs, llms.txt, and the importer for the keclinic.online export bundle.
 * Version: 1.0.0
 * Author: KeClinic
 */

if (!defined('ABSPATH')) exit;

define('KC_BUNDLE', WP_CONTENT_DIR . '/uploads/kc-import/bundle.json.gz');
define('KC_LIVE', 'https://keclinic.online');

/* ---------- Language ---------- */

function kc_path_lang($path) {
	return preg_match('#^/(ar|ru|de)(/|$)#', $path, $m) ? $m[1] : 'en';
}

/** Language of the current request: the page's own setting, else the URL. */
function kc_lang() {
	static $lang = null;
	if ($lang !== null) return $lang;
	if (is_singular()) {
		$l = get_post_meta(get_queried_object_id(), '_kc_lang', true);
		if ($l) return $lang = $l;
		$path = wp_parse_url(get_permalink(get_queried_object_id()), PHP_URL_PATH) ?: '/';
		return $lang = kc_path_lang($path);
	}
	$path = wp_parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
	return $lang = kc_path_lang($path);
}

add_filter('language_attributes', function ($out) {
	$l = kc_lang();
	return 'lang="' . $l . '" dir="' . ($l === 'ar' ? 'rtl' : 'ltr') . '"';
});

add_filter('locale', function ($locale) {
	if (is_admin() || wp_doing_ajax() || (defined('REST_REQUEST') && REST_REQUEST)) return $locale;
	$path = wp_parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
	$map = ['ar' => 'ar', 'ru' => 'ru_RU', 'de' => 'de_DE'];
	return $map[kc_path_lang($path)] ?? $locale;
});

const KC_LANGS = ['en', 'ar', 'ru', 'de'];

/** Post ids of this page in every language, keyed by language (the page itself included). */
function kc_versions($post_id = 0) {
	$post_id = $post_id ?: get_queried_object_id();
	if (!$post_id) return [];
	$out = [kc_lang() => $post_id];
	$alts = get_post_meta($post_id, '_kc_alts', true);
	if (is_array($alts)) {
		foreach ($alts as $l => $id) if ($id && get_post_status($id) === 'publish') $out[$l] = (int) $id;
	}
	return $out;
}

/** The same page in another language (URL), or that language's home page. */
function kc_alt_url($lang = null, $post_id = 0) {
	if ($lang === null) $lang = kc_lang() === 'ar' ? 'en' : 'ar';
	$v = kc_versions($post_id);
	if (!empty($v[$lang])) return get_permalink($v[$lang]);
	return home_url($lang === 'en' ? '/' : '/' . $lang);
}

/** Replace the export's placeholders. */
function kc_fill($html) {
	$map = ['{{site}}' => untrailingslashit(home_url())];
	if (strpos($html, '{{alt') !== false) {
		$map['{{alt}}'] = esc_url(kc_alt_url());
		foreach (KC_LANGS as $l) $map['{{alt:' . $l . '}}'] = esc_url(kc_alt_url($l));
	}
	return strtr($html, $map);
}

/* ---------- Head: hreflang, JSON-LD, locale ---------- */

add_action('wp_head', function () {
	if (!is_singular()) return;
	$id = get_queried_object_id();
	$v = kc_versions($id);
	if (count($v) > 1) {
		foreach (KC_LANGS as $l) if (!empty($v[$l])) echo '<link rel="alternate" hreflang="' . $l . '" href="' . esc_url(get_permalink($v[$l])) . "\" />\n";
		if (!empty($v['en'])) echo '<link rel="alternate" hreflang="x-default" href="' . esc_url(get_permalink($v['en'])) . "\" />\n";
	}
	$ld = get_post_meta($id, '_kc_ld', true);
	if (is_array($ld)) {
		foreach ($ld as $json) echo '<script type="application/ld+json">' . kc_fill($json) . "</script>\n";
	}
	echo '<meta name="theme-color" content="#0b0b10" />' . "\n";
}, 2);

// Our pages carry their own structured data (Organization, breadcrumbs, FAQ, Article, SoftwareApplication).
add_filter('wpseo_json_ld_output', '__return_false');
add_filter('wpseo_locale', function ($l) { return ['ar' => 'ar_EG', 'ru' => 'ru_RU', 'de' => 'de_DE'][kc_lang()] ?? 'en_US'; });
add_filter('wpseo_opengraph_type', function ($t) {
	if (!is_singular()) return $t;
	$type = get_post_meta(get_queried_object_id(), '_kc_type', true);
	return $type === 'article' || ($type === '' && get_post_type() === 'post') ? 'article' : 'website';
});
add_filter('wpseo_enhanced_slack_data', '__return_empty_array');

/* ---------- Redirects from the old URL scheme ---------- */

add_action('template_redirect', function () {
	$path = wp_parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
	$path = '/' . trim($path, '/');
	// English used to live under /en.
	if ($path === '/en' || strpos($path, '/en/') === 0) {
		$to = substr($path, 3) ?: '/';
		wp_safe_redirect(home_url($to), 301, 'KeClinic');
		exit;
	}
	if ($path === '/llms.txt') {
		header('Content-Type: text/plain; charset=utf-8');
		echo kc_fill((string) get_option('kc_llms', ''));
		exit;
	}
	if ($path === '/blog/rss.xml' || $path === '/ar/blog/rss.xml') {
		wp_safe_redirect(home_url(substr($path, 0, -8)), 301, 'KeClinic');
		exit;
	}
	if (is_singular() && ($to = get_post_meta(get_queried_object_id(), '_kc_redirect', true))) {
		wp_safe_redirect(home_url($to), 301, 'KeClinic');
		exit;
	}
}, 1);

/* ---------- Cleanup ---------- */

add_action('init', function () {
	remove_action('wp_head', 'print_emoji_detection_script', 7);
	remove_action('wp_print_styles', 'print_emoji_styles');
	remove_action('wp_head', 'wp_generator');
	remove_action('wp_head', 'rsd_link');
	remove_action('wp_head', 'wlwmanifest_link');
	remove_action('wp_head', 'wp_shortlink_wp_head');
	remove_action('wp_head', 'wp_oembed_add_discovery_links');
	remove_action('wp_head', 'rest_output_link_wp_head');
	remove_action('wp_head', 'feed_links_extra', 3);
});
add_filter('xmlrpc_enabled', '__return_false');
add_action('after_setup_theme', function () {
	remove_action('wp_enqueue_scripts', 'wp_enqueue_global_styles');
	remove_action('wp_footer', 'wp_enqueue_global_styles', 1);
	remove_action('wp_body_open', 'wp_global_styles_render_svg_filters');
});
add_filter('wp_img_tag_add_auto_sizes', '__return_false');

/* ---------- Importer ---------- */

function kc_bundle() {
	static $b = null;
	if ($b !== null) return $b;
	if (!file_exists(KC_BUNDLE)) return new WP_Error('kc_no_bundle', 'Upload the bundle first.');
	$b = json_decode(gzdecode(file_get_contents(KC_BUNDLE)), true);
	return $b ?: new WP_Error('kc_bad_bundle', 'Bundle could not be read.');
}

function kc_find($path) {
	$q = get_posts(['post_type' => 'page', 'post_status' => 'any', 'meta_key' => '_kc_path', 'meta_value' => $path, 'numberposts' => 1, 'fields' => 'ids']);
	return $q ? (int) $q[0] : 0;
}

/** Parent page for a path, creating redirecting placeholders for segments that are not pages (e.g. /blog/category). */
function kc_parent($path) {
	$parent = rtrim(dirname($path), '/');
	if ($parent === '' || $parent === '/') return 0;
	$id = kc_find($parent);
	if ($id) return $id;
	$id = wp_insert_post([
		'post_type' => 'page', 'post_status' => 'publish', 'post_title' => basename($parent), 'post_name' => basename($parent),
		'post_parent' => kc_parent($parent), 'post_content' => '',
	]);
	update_post_meta($id, '_kc_path', $parent);
	update_post_meta($id, '_kc_lang', kc_path_lang($parent));
	update_post_meta($id, '_kc_redirect', dirname($parent) === '/' ? '/' : dirname($parent));
	update_post_meta($id, '_yoast_wpseo_meta-robots-noindex', '1');
	return $id;
}

function kc_import_page($p) {
	$path = $p['path'];
	$id = kc_find($path);
	$slug = $path === '/' ? 'home' : basename($path);
	$content = "<!-- wp:html -->\n" . str_replace('{{site}}', '', $p['main']) . "\n<!-- /wp:html -->";
	$title = preg_replace('/\s*·\s*KeClinic$/u', '', (string) $p['title']);
	$post = [
		'ID' => $id, 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => $title ?: $slug, 'post_name' => $slug,
		'post_parent' => $path === '/' ? 0 : kc_parent($path), 'post_content' => wp_slash($content), 'comment_status' => 'closed', 'ping_status' => 'closed',
	];
	if (!empty($p['published'])) $post['post_date'] = get_date_from_gmt(gmdate('Y-m-d H:i:s', strtotime($p['published'])));
	kses_remove_filters();
	$id = wp_insert_post($post, true);
	kses_init_filters();
	if (is_wp_error($id)) return $id;
	update_post_meta($id, '_kc_path', $path);
	update_post_meta($id, '_kc_old', $p['old']);
	update_post_meta($id, '_kc_lang', $p['lang']);
	update_post_meta($id, '_kc_alt_paths', isset($p['alts']) ? (array) $p['alts'] : (!empty($p['alt']) ? [($p['lang'] === 'ar' ? 'en' : 'ar') => $p['alt']] : []));
	delete_post_meta($id, '_kc_alt_path');
	update_post_meta($id, '_kc_type', (string) $p['type']);
	update_post_meta($id, '_kc_og', (string) $p['og']);
	update_post_meta($id, '_kc_ld', wp_slash($p['ld']));
	update_post_meta($id, '_yoast_wpseo_title', wp_slash((string) $p['title']));
	update_post_meta($id, '_yoast_wpseo_metadesc', wp_slash((string) $p['desc']));
	delete_post_meta($id, '_kc_redirect');
	delete_post_meta($id, '_yoast_wpseo_meta-robots-noindex');
	return $id;
}

function kc_write_assets($b) {
	$dir = get_theme_root() . '/keclinic/assets';
	wp_mkdir_p($dir . '/fonts');
	file_put_contents($dir . '/site.css', $b['css']);
	foreach ($b['fonts'] as $name => $data) file_put_contents($dir . '/fonts/' . basename($name), base64_decode($data));
	update_option('kc_chrome', $b['chrome'], true);
	update_option('kc_llms', $b['llms'], false);
	update_option('kc_bundle_built', $b['built'], false);
	foreach (($b['icons'] ?? []) as $name => $data) file_put_contents($dir . '/' . basename($name), base64_decode($data));
}

/** One-time site settings: Yoast archives and identity, sample content removed. */
function kc_setup() {
	$out = [];
	foreach (['hello-world' => 'post', 'sample-page' => 'page'] as $slug => $type) {
		$p = get_page_by_path($slug, OBJECT, $type);
		if ($p) { wp_delete_post($p->ID, true); $out[] = "deleted $slug"; }
	}
	$priv = (int) get_option('wp_page_for_privacy_policy');
	if ($priv && get_post_status($priv) === 'draft') { wp_delete_post($priv, true); update_option('wp_page_for_privacy_policy', 0); $out[] = 'deleted privacy draft'; }
	if (class_exists('WPSEO_Options')) {
		foreach ([
			'disable-author' => true, 'disable-date' => true, 'disable-attachment' => true, 'disable-post_format' => true,
			'company_or_person' => 'company', 'company_name' => 'KeClinic', 'website_name' => 'KeClinic', 'separator' => 'sc-middot',
			'noindex-tax-category' => true, 'noindex-tax-post_tag' => true, 'noindex-tax-post_format' => true,
		] as $k => $v) WPSEO_Options::set($k, $v);
		WPSEO_Options::set('enable_admin_bar_menu', false);
		$out[] = 'yoast set';
	}
	return $out;
}

add_action('rest_api_init', function () {
	$admin = function () { return current_user_can('manage_options'); };

	// POST /kc/v1/import?offset=0&limit=25 — pages in path-depth order; offset 0 also writes CSS, fonts and chrome.
	register_rest_route('kc/v1', '/import', ['methods' => 'POST', 'permission_callback' => $admin, 'callback' => function (WP_REST_Request $r) {
		$b = kc_bundle();
		if (is_wp_error($b)) return $b;
		$pages = $b['pages'];
		usort($pages, function ($x, $y) { return substr_count($x['path'], '/') - substr_count($y['path'], '/') ?: strcmp($x['path'], $y['path']); });
		$off = (int) $r->get_param('offset');
		$lim = (int) ($r->get_param('limit') ?: 25);
		if ($off === 0) kc_write_assets($b);
		$done = [];
		foreach (array_slice($pages, $off, $lim) as $p) {
			$id = kc_import_page($p);
			$done[] = is_wp_error($id) ? $p['path'] . ' ERROR ' . $id->get_error_message() : $p['path'];
		}
		$next = $off + $lim < count($pages) ? $off + $lim : null;
		if ($next === null) kc_link_all();
		return ['total' => count($pages), 'next' => $next, 'done' => $done];
	}]);

	register_rest_route('kc/v1', '/setup', ['methods' => 'POST', 'permission_callback' => $admin, 'callback' => function () { return kc_setup(); }]);

	// POST /kc/v1/og?offset=0&limit=10 — social images from the live site as featured images.
	register_rest_route('kc/v1', '/og', ['methods' => 'POST', 'permission_callback' => $admin, 'callback' => function (WP_REST_Request $r) {
		require_once ABSPATH . 'wp-admin/includes/media.php';
		require_once ABSPATH . 'wp-admin/includes/file.php';
		require_once ABSPATH . 'wp-admin/includes/image.php';
		$ids = get_posts(['post_type' => 'page', 'post_status' => 'publish', 'meta_key' => '_kc_og', 'numberposts' => -1, 'fields' => 'ids', 'orderby' => 'ID', 'order' => 'ASC']);
		$off = (int) $r->get_param('offset');
		$lim = (int) ($r->get_param('limit') ?: 10);
		// Images come from the live Next site by default, or from the repo (raw GitHub, apps/web/public) at a given commit.
		$base = KC_LIVE;
		$sha = (string) $r->get_param('sha');
		if (preg_match('/^[0-9a-f]{40}$/', $sha)) $base = 'https://raw.githubusercontent.com/mostafa-hatata/keclinic-erp/' . $sha . '/apps/web/public';
		$out = [];
		foreach (array_slice($ids, $off, $lim) as $id) {
			$og = get_post_meta($id, '_kc_og', true);
			if (!$og || get_post_thumbnail_id($id)) continue;
			$existing = get_posts(['post_type' => 'attachment', 'meta_key' => '_kc_og_src', 'meta_value' => $og, 'numberposts' => 1, 'fields' => 'ids']);
			$att = $existing ? $existing[0] : media_sideload_image($base . $og, $id, get_the_title($id), 'id');
			if (is_wp_error($att)) { $out[] = $og . ' ERROR ' . $att->get_error_message(); continue; }
			update_post_meta($att, '_kc_og_src', $og);
			set_post_thumbnail($id, $att);
			$out[] = $og;
		}
		return ['total' => count($ids), 'next' => $off + $lim < count($ids) ? $off + $lim : null, 'done' => $out];
	}]);
});

/** Pair every page with its versions in the other languages. */
function kc_link_all() {
	$ids = get_posts(['post_type' => 'page', 'post_status' => 'any', 'meta_key' => '_kc_alt_paths', 'numberposts' => -1, 'fields' => 'ids']);
	foreach ($ids as $id) {
		$alts = [];
		foreach ((array) get_post_meta($id, '_kc_alt_paths', true) as $l => $path) {
			$alt_id = $path ? kc_find($path) : 0;
			if ($alt_id) $alts[$l] = $alt_id;
		}
		update_post_meta($id, '_kc_alts', $alts);
		delete_post_meta($id, '_kc_alt');
	}
	$home = kc_find('/');
	if ($home) {
		update_option('show_on_front', 'page');
		update_option('page_on_front', $home);
	}
	flush_rewrite_rules(false);
}
