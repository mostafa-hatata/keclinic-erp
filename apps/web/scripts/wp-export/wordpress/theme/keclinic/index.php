<?php
get_header();
?>
<main class="overflow-x-clip">
	<section class="relative overflow-hidden bg-ink pb-16 pt-32 text-white">
		<div class="container-x relative">
			<h1 class="h-display max-w-3xl"><?php echo esc_html(is_search() ? get_search_query() : wp_get_document_title()); ?></h1>
		</div>
	</section>
	<section class="container-x py-16">
		<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
		<?php while (have_posts()) { the_post(); ?>
			<a href="<?php the_permalink(); ?>" class="card block p-6 hover:shadow-lg">
				<h2 class="text-lg font-semibold"><?php the_title(); ?></h2>
				<p class="mt-2 text-sm text-muted"><?php echo esc_html(wp_trim_words(get_the_excerpt(), 24)); ?></p>
			</a>
		<?php } ?>
		</div>
		<div class="mt-10"><?php the_posts_pagination(); ?></div>
	</section>
</main>
<?php
get_footer();
