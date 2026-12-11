<?php
get_header();
while (have_posts()) {
	the_post();
	if (kc_is_imported()) {
		echo '<main class="overflow-x-clip">' . do_blocks(get_the_content()) . '</main>';
	} else {
		get_template_part('parts/article');
	}
}
get_footer();
