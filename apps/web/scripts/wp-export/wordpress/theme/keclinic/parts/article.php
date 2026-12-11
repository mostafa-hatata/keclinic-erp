<?php
/** Pages and posts written in the WordPress editor: same look as the site's article pages. */
?>
<main class="overflow-x-clip">
	<section class="relative overflow-hidden bg-ink pb-16 pt-32 text-white sm:pt-36">
		<div aria-hidden class="grid-bg absolute inset-0"></div>
		<div class="container-x relative max-w-3xl">
			<?php if (get_post_type() === 'post') { ?><p class="text-sm text-white/60"><?php echo esc_html(get_the_date()); ?></p><?php } ?>
			<h1 class="h-display mt-3"><?php the_title(); ?></h1>
			<?php if (has_excerpt()) { ?><p class="mt-5 text-lg leading-relaxed text-white/65"><?php echo esc_html(get_the_excerpt()); ?></p><?php } ?>
		</div>
	</section>
	<article class="container-x max-w-3xl py-16">
		<div class="kc-prose"><?php the_content(); ?></div>
	</article>
</main>
