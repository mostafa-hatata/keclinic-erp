<?php echo kc_chrome('footer'); ?>
<?php echo kc_chrome('fab'); ?>
<?php if (is_front_page() || (is_page() && in_array(get_post_meta(get_queried_object_id(), '_kc_path', true), ['/', '/ar'], true))) echo kc_chrome('sticky'); ?>
<?php wp_footer(); ?>
</body>
</html>
