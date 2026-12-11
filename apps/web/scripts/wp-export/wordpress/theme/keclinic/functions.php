<?php
if (!defined('ABSPATH')) exit;

add_action('after_setup_theme', function () {
	add_theme_support('title-tag');
	add_theme_support('post-thumbnails');
	add_theme_support('html5', ['script', 'style', 'search-form', 'gallery', 'caption']);
	add_theme_support('responsive-embeds');
});

function kc_asset_ver($file) {
	$p = get_template_directory() . '/assets/' . $file;
	return file_exists($p) ? (string) filemtime($p) : '1';
}

add_action('wp_enqueue_scripts', function () {
	$uri = get_template_directory_uri() . '/assets/';
	wp_enqueue_style('kc-site', $uri . 'site.css', [], kc_asset_ver('site.css'));
	wp_enqueue_style('kc-extra', $uri . 'kc.css', ['kc-site'], kc_asset_ver('kc.css'));
	wp_enqueue_script('kc', $uri . 'kc.js', [], kc_asset_ver('kc.js'), ['in_footer' => true, 'strategy' => 'defer']);
	// Imported pages are plain HTML styled by site.css: core block styles are only needed on pages written in the editor.
	if (is_singular() && get_post_meta(get_queried_object_id(), '_kc_path', true) && !get_post_meta(get_queried_object_id(), '_kc_redirect', true)) {
		wp_dequeue_style('wp-block-library');
		wp_dequeue_style('wp-block-library-theme');
		wp_dequeue_style('classic-theme-styles');
		wp_dequeue_style('global-styles');
	}
}, 20);

// Preload the font the page needs first.
add_action('wp_head', function () {
	$dir = get_template_directory() . '/assets/fonts/';
	$want = function_exists('kc_lang') && kc_lang() === 'ar' ? 'readex-pro-arabic' : 'readex-pro-latin-wght';
	foreach ((array) glob($dir . '*.woff2') as $f) {
		if (strpos(basename($f), $want) === 0) {
			echo '<link rel="preload" href="' . esc_url(get_template_directory_uri() . '/assets/fonts/' . basename($f)) . '" as="font" type="font/woff2" crossorigin />' . "\n";
		}
	}
}, 1);

// Favicon from the site's own icons unless one is set in Settings > General.
add_action('wp_head', function () {
	if (has_site_icon()) return;
	$u = get_template_directory_uri() . '/assets/';
	echo '<link rel="icon" href="' . esc_url($u . 'icon.svg') . '" type="image/svg+xml" />' . "\n";
	echo '<link rel="apple-touch-icon" href="' . esc_url($u . 'logo.png') . '" />' . "\n";
}, 3);

/** Site chrome (header, footer, WhatsApp button) for the current language, from the import. */
function kc_chrome($part) {
	$c = get_option('kc_chrome');
	$l = function_exists('kc_lang') ? kc_lang() : 'en';
	$html = $c[$l][$part] ?? '';
	return function_exists('kc_fill') ? kc_fill($html) : $html;
}

/** Imported pages keep their exact HTML: no texturize or autop. */
function kc_is_imported($id = 0) {
	return (bool) get_post_meta($id ?: get_the_ID(), '_kc_path', true);
}
